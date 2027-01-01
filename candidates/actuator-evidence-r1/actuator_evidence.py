"""Read-only pre-assembly screen for civilian articulated robot studies.

No device I/O, actuator commands, wiring instructions or automatic approvals.
A reviewer supplies explicit values and evidence references. An evidence digest
is a provenance pointer, not proof of authenticity or a verified datasheet.
"""
from __future__ import annotations

import math
import re

SCHEMA = "roboficina.actuator_evidence_screen/1"
IDENT = re.compile(r"[a-zA-Z0-9_-]{1,64}")
SHA = re.compile(r"[0-9a-f]{64}")


def numeric(x, *, positive=False):
    return (type(x) in (int, float) and math.isfinite(x)
            and (0 < x <= 1_000_000 if positive else 0 <= x <= 1_000_000))


def check(cond, message):
    if not cond:
        raise ValueError(message)


def identity(x):
    return isinstance(x, str) and IDENT.fullmatch(x) is not None


def bounded_rows(value, maximum, name):
    check(isinstance(value, list) and 0 < len(value) <= maximum, f"{name}: inventory")
    check(all(isinstance(row, dict) for row in value), f"{name}: records")
    result = {}
    for row in value:
        ident = row.get("id")
        check(identity(ident) and ident not in result, f"{name}: id")
        result[ident] = row
    return result


def evidence_ref(row, fields, sources):
    refs = row.get("evidence")
    return isinstance(refs, dict) and all(
        isinstance(refs.get(field), str) and refs[field] in sources for field in fields
    )


def voltage_range(value):
    check(isinstance(value, (list, tuple)) and len(value) == 2
          and all(numeric(x, positive=True) for x in value) and value[0] <= value[1],
          "invalid voltage range")
    return value


def screen(plan):
    check(isinstance(plan, dict), "plan must be an object")
    sources = bounded_rows(plan.get("sources"), 256, "sources")
    for row in sources.values():
        check(row.get("kind") in {"synthetic", "manufacturer_document", "reviewed_measurement"}
              and isinstance(row.get("sha256"), str) and SHA.fullmatch(row["sha256"]),
              "source metadata invalid")
    rails = bounded_rows(plan.get("rails"), 32, "rails")
    motors = bounded_rows(plan.get("actuators"), 64, "actuators")
    joints = bounded_rows(plan.get("joints"), 64, "joints")
    cases = bounded_rows(plan.get("scenarios"), 128, "scenarios")
    margin = plan.get("load_factor")
    check(numeric(margin, positive=True) and 1 <= margin <= 4, "load factor")
    issues = []
    rows = []
    def issue(code, subject, kind):
        issues.append({"code": code, "subject": subject, "kind": kind})
    seen_channels = set()
    seen_motors = set()

    for rail_id, rail in rails.items():
        lo, hi = voltage_range(rail.get("voltage_v"))
        for field in ("continuous_a", "peak_a", "connector_a"):
            value = rail.get(field)
            check(value is None or numeric(value, positive=True), f"rail {field}")
        if rail.get("continuous_a") is not None and rail.get("peak_a") is not None:
            check(rail["continuous_a"] <= rail["peak_a"], "rail continuous exceeds peak")
        if not all(rail.get(k) is not None for k in ("continuous_a", "peak_a", "connector_a")):
            issue("RAIL_RATING_MISSING", rail_id, "hold")
        if not evidence_ref(rail, ("voltage_v", "continuous_a", "peak_a", "connector_a"), sources):
            issue("RAIL_EVIDENCE_MISSING", rail_id, "hold")

    for motor_id, motor in motors.items():
        rail_id = motor.get("rail")
        check(identity(rail_id) and rail_id in rails, "unknown actuator rail")
        control = motor.get("controller")
        channel = motor.get("channel")
        check(identity(control) and type(channel) is int and 0 <= channel <= 4095, "channel")
        check((control, channel) not in seen_channels, "duplicate controller channel")
        seen_channels.add((control, channel))
        vlo, vhi = voltage_range(motor.get("supported_voltage_v"))
        rlo, rhi = rails[rail_id]["voltage_v"]
        if rlo < vlo or rhi > vhi:
            issue("VOLTAGE_RANGE_INCOMPATIBLE", motor_id, "fail")
        for k in ("continuous_nm", "stall_nm", "stall_a"):
            value = motor.get(k)
            check(value is None or numeric(value, positive=True), f"actuator {k}")
            if value is None:
                issue(k.upper() + "_MISSING", motor_id, "hold")
        if motor.get("continuous_nm") is not None and motor.get("stall_nm") is not None:
            check(motor["continuous_nm"] < motor["stall_nm"],
                  "continuous torque must be below momentary stall")
        if not evidence_ref(motor, ("supported_voltage_v", "continuous_nm", "stall_nm", "stall_a"), sources):
            issue("ACTUATOR_EVIDENCE_MISSING", motor_id, "hold")

    for joint_id, joint in joints.items():
        motor_id = joint.get("actuator")
        check(identity(motor_id) and motor_id in motors and motor_id not in seen_motors,
              "joint actuator mapping must be one-to-one")
        seen_motors.add(motor_id)
        limits = joint.get("range_deg")
        neutral = joint.get("neutral_deg")
        clearance = joint.get("stop_clearance_deg")
        check(isinstance(limits, list) and len(limits) == 2
              and all(type(x) in (int, float) and math.isfinite(x) and -360 <= x <= 360 for x in limits)
              and limits[0] < limits[1]
              and type(neutral) in (int, float) and math.isfinite(neutral)
              and numeric(clearance, positive=True), "joint calibration values")
        if not limits[0] + clearance <= neutral <= limits[1] - clearance:
            issue("NEUTRAL_NEAR_STOP", joint_id, "fail")
        if not evidence_ref(joint, ("range_deg", "neutral_deg", "stop_clearance_deg"), sources):
            issue("CALIBRATION_EVIDENCE_MISSING", joint_id, "hold")
    check(seen_motors == set(motors), "unassigned actuator")

    for rail_id, rail in rails.items():
        stall = [m.get("stall_a") for m in motors.values() if m["rail"] == rail_id]
        if not stall:
            issue("UNUSED_RAIL", rail_id, "hold")
        elif any(v is None for v in stall):
            issue("FAULT_CURRENT_UNKNOWN", rail_id, "hold")
        elif rail.get("peak_a") is not None:
            fault = math.fsum(stall)
            if fault * margin > rail["peak_a"]:
                issue("SIMULTANEOUS_STALL_PEAK_BOUND_EXCEEDED", rail_id, "fail")
            rows.append({"rail": rail_id, "scenario": "all_stall_upper_bound",
                         "planning_current_a": fault * margin, "kind": "fault_bound_not_normal_load"})

    for case_id, case in cases.items():
        loads = bounded_rows(case.get("loads"), 64, "loads")
        check(set(loads) == set(joints), "load scenario must cover all joints")
        currents = {rail: [] for rail in rails}
        for joint_id, load in loads.items():
            motor_id = joints[joint_id]["actuator"]
            motor = motors[motor_id]
            rail_id = motor["rail"]
            check(numeric(load.get("required_nm")) and numeric(load.get("current_a")),
                  "scenario demand missing/non-finite")
            angle = load.get("angle_deg")
            check(type(angle) in (int, float) and math.isfinite(angle), "scenario angle invalid")
            lo, hi = joints[joint_id]["range_deg"]
            gap = joints[joint_id]["stop_clearance_deg"]
            if not lo + gap <= angle <= hi - gap:
                issue("POSE_NEAR_OR_BEYOND_STOP", f"{case_id}/{joint_id}", "fail")
            if not evidence_ref(load, ("angle_deg", "required_nm", "current_a"), sources):
                issue("SCENARIO_EVIDENCE_MISSING", f"{case_id}/{joint_id}", "hold")
            if motor.get("continuous_nm") is not None and load["required_nm"] * margin > motor["continuous_nm"]:
                issue("CONTINUOUS_TORQUE_BOUND_EXCEEDED", f"{case_id}/{joint_id}", "fail")
            if motor.get("stall_a") is not None and load["current_a"] > motor["stall_a"]:
                issue("DECLARED_LOAD_EXCEEDS_STALL_CURRENT", f"{case_id}/{joint_id}", "fail")
            currents[rail_id].append(load["current_a"])
        for rail_id, values in currents.items():
            rail = rails[rail_id]
            draw = math.fsum(values) * margin
            ratings = [rail.get(k) for k in ("continuous_a", "connector_a")]
            if all(v is not None for v in ratings) and draw > min(ratings):
                issue("CONTINUOUS_RAIL_BOUND_EXCEEDED", f"{case_id}/{rail_id}", "fail")
            rows.append({"rail": rail_id, "scenario": case_id,
                         "planning_current_a": draw, "kind": "declared_load_bound"})

    if plan.get("separate_logic_power_reviewed") is not True:
        issue("LOGIC_SUPPLY_AND_RETURN_PATH_REVIEW_MISSING", "system", "hold")
    if not evidence_ref(plan, ("separate_logic_power_reviewed", "load_factor"), sources):
        issue("SYSTEM_EVIDENCE_MISSING", "system", "hold")
    status = ("screen_fail" if any(i["kind"] == "fail" for i in issues)
              else "hold_missing_data" if issues else "screen_pass_only")
    return {"schema": SCHEMA, "status": status, "issues": issues,
            "rail_rows": rows, "source_references": sorted(sources),
            "declared_source_kinds": sorted({row["kind"] for row in sources.values()}),
            "source_bytes_verified": False, "actual_geometry_verified": False,
            "dynamic_stability_verified": False, "thermal_duration_verified": False,
            "physical_power_allowed": False, "firmware_allowed": False,
            "manufacturing_allowed": False, "hardware_execution_allowed": False,
            "limitations": ["No upstream supply aggregation or wiring/temperature certification.",
                            "No contact, swept-mesh, payload or dynamic torque simulation.",
                            "Continuous rating must be explicitly documented; stall is not continuous.",
                            "Only the declared scenarios and supplied references are screened."]}
