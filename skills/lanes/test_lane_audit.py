#!/usr/bin/env python3
"""lane-audit's order of work, on made-up beads. Run by skills/check."""
import importlib.machinery, importlib.util, pathlib, sys, unittest

sys.dont_write_bytecode = True
loader = importlib.machinery.SourceFileLoader("lane_audit", str(pathlib.Path(__file__).with_name("lane-audit")))
audit = importlib.util.module_from_spec(importlib.util.spec_from_loader("lane_audit", loader))
loader.exec_module(audit)

def bead(i, wsjf=None, priority=2, day=1, labels=(), **more):
    return {"id": i, "title": i, "priority": priority, "created_at": f"2026-12-{day:02}",
            "labels": [*([f"wsjf:{wsjf}"] if wsjf else []), *labels], **more}

def order(items, waits=None):
    r, p0, unscored = audit.priorities(items, waits or {})
    return [(x["id"], x["should_be"]) for x in r["scored"]], [b["id"] for b in p0], [b["id"] for b in unscored]

class Priorities(unittest.TestCase):
    def test_broken_now_stands_outside_the_scores(self):
        self.assertEqual(order([bead("a", "5-5-1"), bead("broken", priority=0)]), ([("a", 1)], ["broken"], []))

    def test_costly_waiting_goes_before_a_higher_score(self):
        # (8+3)/3 is 3.7, (5+1)/1 is 6: the class decides first
        self.assertEqual(order([bead("quick", "5-1-1"), bead("urgent", "8-3-3")])[0], [("urgent", 1), ("quick", 2)])

    def test_in_a_class_the_score_decides_then_urgency_size_age(self):
        got = order([bead("young", "5-1-2", day=9), bead("old", "5-1-2", day=1), bead("small", "5-1-1"), bead("pressing", "3-3-2")])[0]
        self.assertEqual([i for i, _ in got], ["small", "pressing", "old", "young"])

    def test_a_tiny_nicety_stays_p3(self):
        self.assertEqual(order([bead("nicety", "1-1-1"), bead("big", "5-1-3")])[0], [("big", 2), ("nicety", 3)])

    def test_a_weak_backlog_makes_nothing_p1(self):
        self.assertEqual({c for _, c in order([bead("a", "1-1-1"), bead("b", "3-1-1")])[0]}, {3})

    def test_parked_work_is_never_offered(self):
        self.assertEqual(order([bead("someday", "8-5-1", priority=4)]), ([], [], []))

    def test_the_operators_priority_stays(self):
        got = order([bead("asked", "1-1-3", priority=1, labels=["priority:operator"]), bead("unscored", priority=3, labels=["priority:operator"]), bead("p2", "5-1-1")])
        self.assertEqual(got, ([("asked", 1), ("p2", 2), ("unscored", 3)], [], []))

    def test_a_blocker_takes_class_and_score_down_the_chain(self):
        items = [bead("base", "1-1-1"), bead("middle", "3-1-2"), bead("goal", "5-5-1"), bead("other", "5-1-1")]
        got = order(items, {"goal": ["middle"], "middle": ["base"]})[0]
        self.assertEqual(dict(got), {"base": 1, "middle": 1, "goal": 1, "other": 2})

    def test_beads_without_a_valid_score_are_named(self):
        self.assertEqual(order([bead("none"), bead("wrong", "4-4-4"), bead("ok", "3-3-1")]), ([("ok", 2)], [], ["none", "wrong"]))

    def test_the_same_in_whatever_order_beads_come(self):
        items = [bead("a", "3-3-2"), bead("b", "3-3-2"), bead("c", "5-1-2")]
        self.assertEqual(order(items), order(items[::-1]))

class Tiers(unittest.TestCase):
    def test_from_its_own_label_or_an_old_model_label(self):
        got = [audit.tier(bead("x", labels=l)) for l in (["tier:3"], ["model:sonnet"], ["model:deepseek"], ["model:terra"], ["model:opus"], ["model:sonnet", "tier:1"], [])]
        self.assertEqual(got, [3, 2, 1, 1, 3, 1, None])

    def test_a_tier_changes_neither_class_nor_place(self):
        self.assertEqual(order([bead("a", "5-1-1", labels=["tier:3"]), bead("b", "5-1-2", labels=["tier:1"])])[0], [("a", 2), ("b", 2)])

    def test_more_effort_at_the_same_worth_comes_later(self):
        self.assertEqual([i for i, _ in order([bead("rework", "5-1-3"), bead("clean", "5-1-2")])[0]], ["clean", "rework"])

class Flow(unittest.TestCase):
    def test_a_bead_counts_once_at_its_furthest_stage(self):
        self.assertEqual([audit.stage(s) for s in ([], ["pushed"], ["fix CI", "review"], ["review", "merge queue"])], ["writing", "in CI", "review", "merge queue"])

    def test_start_more_when_everything_moves(self):
        self.assertTrue(audit.flow(["writing", "in CI", "merge queue"], 1)[0])
        self.assertTrue(audit.flow([], 0)[0])

    def test_a_free_place_is_no_reason_while_reviews_pile_up(self):
        go, why = audit.flow(["review"] * 3 + ["writing"], 0)
        self.assertFalse(go); self.assertIn("3 wait for review", why)

    def test_work_sent_back_is_waiting_not_writing(self):
        self.assertEqual(audit.stage(["sent back"]), "sent back")
        self.assertFalse(audit.flow(["sent back"] * 3, 0)[0])

    def test_a_branch_held_on_purpose_waits_for_nobody(self):
        self.assertTrue(audit.flow([audit.stage(["held"])] * 5, 0)[0])

    def test_broken_branches_count_as_waiting(self):
        self.assertFalse(audit.flow(["fix CI", "fix CI", "review"], 0)[0])

    def test_a_long_merge_queue_stops_new_work(self):
        self.assertFalse(audit.flow([], audit.QUEUE_LIMIT + 1)[0])
        self.assertTrue(audit.flow([], audit.QUEUE_LIMIT)[0])

    def test_it_starts_again_when_the_pile_is_gone(self):
        self.assertFalse(audit.flow(["review"] * 4, 0)[0])
        self.assertTrue(audit.flow(["review", "writing"], 0)[0])

if __name__ == "__main__":
    unittest.main()
