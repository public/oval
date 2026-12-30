#!/usr/bin/env python3
"""The coordinator template's tiers: each names models, the zone allows them all, and a model that may do a tier may
do every tier below it (or a stand-in would be weaker than the work needs). Reads only the template."""
import pathlib, re, sys

text = (pathlib.Path(__file__).resolve().parent.parent / "manifests/coordinator.yaml").read_text()

def check(text):
    tiers = {int(n): [m.strip() for m in ms.split(",") if m.strip()] for n, ms in re.findall(r"^\s*tier (\d): \[(.*)\]$", text, re.M)}
    zone = re.search(r"^      models: \[(.*)\]$", text, re.M)
    if sorted(tiers) != [1, 2, 3] or not zone:
        return [f"found tiers {sorted(tiers)} and {'a' if zone else 'no'} zone model list; expected tiers 1 to 3 and the list"]
    allowed = {m.strip() for m in zone.group(1).split(",")}
    bad = [f"tier {n} has no model" for n, ms in tiers.items() if not ms]
    # The zone lists Claude's and OpenCode Go's models without their provider, OpenAI's with it.
    bad += [f"tier {n}: the zone doesn't allow {m}" for n, ms in tiers.items() for m in ms if m not in allowed and m.split("/")[-1] not in allowed]
    return bad + [f"{m} may do tier {n} but not tier {n - 1}" for n in (2, 3) for m in tiers[n] if m not in tiers[n - 1]]

if __name__ == "__main__":
    problems = check(text)
    # The check itself: a hole in a tier must be seen.
    assert check(re.sub(r"tier 1: \[.*\]", "tier 1: [nobody/x]", text)), "check-tiers doesn't notice a wrong tier"
    print("\n".join(problems) or "tiers: ok")
    sys.exit(bool(problems))
