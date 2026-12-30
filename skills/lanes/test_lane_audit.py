#!/usr/bin/env python3
"""lane-audit's order of work, on made-up beads. Run by skills/check."""
import importlib.machinery, importlib.util, pathlib, unittest

loader = importlib.machinery.SourceFileLoader("lane_audit", str(pathlib.Path(__file__).with_name("lane-audit")))
import sys; sys.dont_write_bytecode = True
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

if __name__ == "__main__":
    unittest.main()
