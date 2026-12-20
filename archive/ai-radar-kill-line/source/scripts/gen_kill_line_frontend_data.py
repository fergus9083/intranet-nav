#!/usr/bin/env python3
"""Build-time projection: kill_line engine envelope -> compact front-end snapshot.

The engine sample is 1.64 MB / 111 KB gzip, which would blow the site's
200 KB core-gzip gate (baseline ~159 KB, headroom ~41 KB). This script keeps
only the fields the呈现层 consumes (design-plan §11), stores models as a
columnar array (no repeated object keys) and uses short per-model slugs as ids,
remapping every conclusion reference. Typical output ~23 KB gzip.

Usage:
  python3 scripts/gen_kill_line_frontend_data.py \
    --src <kill-line.sample.json> \
    --out public/data/kill-line/snapshot.json

Deterministic, stdlib-only, no network, no secrets. Values are copied verbatim;
no frontier/dominance/ranking is recomputed (contract §8.6 only allows the UI
to recompute the quadrant rectangle and its count).
"""
from __future__ import annotations

import argparse
import json
import re
from pathlib import Path

# Column order is part of the projection contract; the browser reads it from
# `modelFields`, not from a hard-coded positional list.
MODEL_FIELDS = [
    "sid", "name", "provider", "license", "reasoning", "cost", "intel",
    "state", "frontier", "kill", "gap", "value", "extraPct", "rankI", "rankC",
]


def pick(obj, keys):
    return {k: obj[k] for k in keys if obj.get(k) is not None}


def num(value, digits=6):
    """Round for display only; never used to recompute frontier/dominance."""
    if value is None:
        return None
    if digits == 0:
        return int(round(float(value)))
    return round(float(value), digits)


def sig(value, digits=3):
    """Significant-digit rounding keeps the log axis faithful at a fraction of
    the bytes of a full float (all values are display-only copies)."""
    if value is None:
        return None
    return float(f"{float(value):.{digits}g}")


REASON_SHORT = {"high": "h", "low": "l", "medium": "m", "none": "n", "xhigh": "x"}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--src", required=True)
    ap.add_argument("--out", required=True)
    args = ap.parse_args()

    with open(args.src, encoding="utf-8") as fh:
        doc = json.load(fh)

    # Stable, unique short ids. `model_slug` repeats across source pages in the
    # engine sample, so never use it as a primary key.
    sid_by_id = {m["model_id"]: f"k{i}" for i, m in enumerate(doc.get("models", []))}
    for i, x in enumerate(doc.get("free_or_invalid", [])):
        sid_by_id.setdefault(x["model_id"], f"x{i}")

    def sid(ref):
        return sid_by_id.get(ref, ref)

    meta = pick(doc["meta"], [
        "index_version", "is_first_run", "snapshot_time", "updated_at",
        "prev_snapshot_time", "total_models", "valid_models",
        "excluded_models", "frontier_size",
    ])
    cfg = doc.get("config", {})
    axis = pick(cfg.get("axis", {}), ["x_min_default", "x_scale", "y_min", "y_max_cap"])
    quadrant_cfg = {
        "method": cfg.get("quadrant", {}).get("method"),
        "absolute": pick(cfg.get("quadrant", {}).get("absolute", {}),
                         ["cost_threshold", "intelligence_threshold"]),
        "frontier_anchored": pick(cfg.get("quadrant", {}).get("frontier_anchored", {}),
                                  ["intelligence_threshold"]),
        "min_valid_models_for_percentile": cfg.get("quadrant", {}).get("min_valid_models_for_percentile"),
    }
    display = pick(cfg.get("display", {}), ["label_max", "variant_policy"])
    frontier_cfg = pick(cfg.get("frontier", {}), ["line_style", "rank_jump_min"])

    th = doc.get("thresholds", {})
    thresholds = {
        "method": th.get("method"),
        "cost_value_usd": (th.get("cost") or {}).get("value_usd"),
        "cost_mode": (th.get("cost") or {}).get("mode"),
        "intel_value": (th.get("intelligence") or {}).get("value"),
        "intel_mode": (th.get("intelligence") or {}).get("mode"),
        "rect": th.get("rect"),
        "models_in_quadrant": th.get("models_in_quadrant"),
        "population_n": th.get("population_n"),
    }

    fr = doc.get("frontier", {})
    frontier = {
        "size_models": fr.get("size_models"),
        "size_levels": fr.get("size_levels"),
        "levels": [
            pick(l, ["level", "kill_count"]) | {
                "cost": sig(l.get("cost_per_task")),
                "intel": num(l.get("intelligence_index"), 1),
            }
            for l in fr.get("levels", [])
        ],
        "polyline": [{"cost": sig(p.get("cost")), "intel": num(p.get("intelligence"), 1)}
                     for p in fr.get("step_after_polyline", [])],
    }

    def brief_point(p):
        out = pick(p, ["name", "provider", "is_frontier", "state", "note"])
        for src, dst, digits in [
            ("cost", "cost", 4), ("intel", "intel", 1),
            ("kill_count", "kill_count", 0), ("gap_to_frontier", "gap_to_frontier", 0),
            ("value_ratio", "value_ratio", 1), ("extra_cost_pct", "extra_cost_pct", 0),
            ("rank_intelligence", "rank_intelligence", 0),
        ]:
            if p.get(src) is not None:
                out[dst] = num(p[src], digits)
        if p.get("model_id") is not None:
            out["sid"] = sid(p["model_id"])
        return out

    def brief_insight(i):
        out = pick(i, ["type", "title", "detail"])
        if i.get("value_ratio") is not None:
            out["value_ratio"] = num(i["value_ratio"], 1)
        if i.get("model") is not None:
            out["model"] = sid(i["model"])
        if i.get("models"):
            out["models"] = [sid(x) for x in i["models"]]
        return out

    c = doc.get("conclusions", {})
    fs = c.get("frontier_shift", {}) or {}
    conclusions = {
        "headline": c.get("headline"),
        "is_first_run": bool(c.get("is_first_run")),
        "new_on_frontier": [brief_point(x) for x in c.get("new_on_frontier", [])],
        "fell_off_frontier": [brief_point(x) for x in c.get("fell_off_frontier", [])],
        "newly_dominated": [brief_point(x) for x in c.get("newly_dominated", [])],
        "relative_lag_count": len(c.get("relative_lag", []) or []),
        "absolute_lag_count": len(c.get("absolute_lag", []) or []),
        "frontier_shift": {
            "summary": fs.get("summary"),
            "max_intelligence_delta": fs.get("max_intelligence_delta"),
            "min_cost_at_tier50_delta": fs.get("min_cost_at_tier50_delta"),
            "frontier_area_delta_pct": fs.get("frontier_area_delta_pct"),
        },
        "insights": [brief_insight(i) for i in c.get("insights", [])],
        "attractive_quadrant": [
            pick(a, ["name", "cost", "intel", "is_frontier", "value_ratio"])
            for a in (c.get("attractive_quadrant", {}) or {}).get("models_in_quadrant", [])
        ],
        "comparability_notes": c.get("comparability_notes", []) or [],
    }

    excluded = []
    for x in doc.get("free_or_invalid", []):
        excluded.append({
            "sid": sid(x["model_id"]),
            "name": x.get("name"),
            "provider": x.get("provider"),
            "reason": x.get("exclusion_primary_reason"),
            "secondary": x.get("exclusion_secondary_reasons") or [],
        })

    state_code = {
        "FRONTIER_ENTER": "FE", "FRONTIER_EXIT": "FX", "FRONTIER_HOLD": "FH",
        "NEWLY_DOMINATED": "ND", "NEW_MODEL": "NM", "REMOVED": "RM",
        "RANK_UP": "RU", "RANK_DOWN": "RD",
    }
    provider_index = {}

    models = []
    for m in doc.get("models", []):
        provider = m.get("provider")
        state = m.get("state")
        stripped = re.sub(r"\s*\([^)]*\)\s*$", "", str(m.get("name") or ""))
        suffix = stripped.rsplit("-", 1)[-1]
        models.append([
            sid(m["model_id"]),
            int(suffix) if suffix.isdigit() else stripped,
            provider_index.setdefault(provider, len(provider_index)) if provider is not None else None,
            1 if m.get("license") == "open_weights" else 0,
            REASON_SHORT.get(m.get("reasoning_level"), m.get("reasoning_level")),
            sig(m.get("cost_per_task")), num(m.get("intelligence_index"), 1),
            state_code.get(state, state), bool(m.get("is_frontier")), m.get("kill_count"),
            num(m.get("gap_to_frontier"), 0), num(m.get("value_ratio"), 1),
            num(m.get("extra_cost_pct"), 0), m.get("rank_intelligence"),
            m.get("rank_cost"),
        ])

    out = {
        "contract_version": doc.get("contract_version"),
        "meta": meta,
        "axis": axis,
        "config": {"quadrant": quadrant_cfg, "display": display, "frontier": frontier_cfg},
        "thresholds": thresholds,
        "frontier": frontier,
        "modelFields": MODEL_FIELDS,
        "providers": [p for p, _ in sorted(provider_index.items(), key=lambda kv: kv[1])],
        "stateLabels": {v: k for k, v in state_code.items()},
        "models": models,
        "excluded": excluded,
        "conclusions": conclusions,
        "quality": pick(doc.get("quality", {}), ["cross_version", "monotonicity"]),
    }

    dest = Path(args.out)
    dest.parent.mkdir(parents=True, exist_ok=True)
    with open(dest, "w", encoding="utf-8") as fh:
        json.dump(out, fh, ensure_ascii=False, separators=(",", ":"), allow_nan=False)
        fh.write("\n")
    print(f"wrote {dest}: {dest.stat().st_size} B raw")


if __name__ == "__main__":
    main()
