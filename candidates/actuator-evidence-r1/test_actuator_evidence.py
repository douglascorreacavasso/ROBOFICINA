import copy
import unittest
from actuator_evidence import screen


def fixture(n=7):
    refs = lambda *fields: {f: "fixture" for f in fields}
    motors = [{"id": f"a{i}", "rail": f"r{i%2}", "controller": "virtual",
               "channel": i, "supported_voltage_v": [4.5, 6], "continuous_nm": .1,
               "stall_nm": .4, "stall_a": .6,
               "evidence": refs("supported_voltage_v", "continuous_nm", "stall_nm", "stall_a")}
              for i in range(n)]
    joints = [{"id": f"j{i}", "actuator": f"a{i}", "range_deg": [-60, 60],
               "neutral_deg": 0, "stop_clearance_deg": 5,
               "evidence": refs("range_deg", "neutral_deg", "stop_clearance_deg")} for i in range(n)]
    return {"sources": [{"id": "fixture", "kind": "synthetic", "sha256": "0"*64}],
            "rails": [{"id": f"r{i}", "voltage_v": [4.9, 5.1], "continuous_a": 2,
                       "peak_a": 4, "connector_a": 2,
                       "evidence": refs("voltage_v", "continuous_a", "peak_a", "connector_a")} for i in range(2)],
            "actuators": motors, "joints": joints,
            "scenarios": [{"id": "virtual_pose", "loads": [{"id": f"j{i}", "angle_deg": 20,
                            "required_nm": .04, "current_a": .15,
                            "evidence": refs("angle_deg", "required_nm", "current_a")} for i in range(n)]}],
            "load_factor": 1.25, "separate_logic_power_reviewed": True,
            "evidence": refs("load_factor", "separate_logic_power_reviewed")}


class ScreenTest(unittest.TestCase):
    def test_generic_seven(self):
        self.assertEqual(screen(fixture())["status"], "screen_pass_only")
    def test_generic_four(self):
        self.assertEqual(screen(fixture(4))["status"], "screen_pass_only")
    def test_never_authorizes(self):
        r = screen(fixture())
        self.assertFalse(any(v for k,v in r.items() if k.endswith("_allowed") or k.endswith("_verified")))
    def test_no_input_mutation(self):
        p = fixture(); cp = copy.deepcopy(p); self.assertEqual(screen(p),screen(p)); self.assertEqual(p,cp)
    def test_stall_is_not_continuous(self):
        p = fixture(); p["actuators"][0]["continuous_nm"] = None
        self.assertEqual("hold_missing_data",screen(p)["status"])
    def test_stall_continuous_contradiction(self):
        p = fixture(); p["actuators"][0]["continuous_nm"] = .4
        with self.assertRaises(ValueError): screen(p)
    def test_continuous_overload_below_stall(self):
        p = fixture(); p["scenarios"][0]["loads"][0]["required_nm"] = .15
        self.assertIn("CONTINUOUS_TORQUE_BOUND_EXCEEDED",[i["code"] for i in screen(p)["issues"]])
    def test_rail_connector_limit(self):
        p = fixture(); p["rails"][0]["connector_a"] = .5
        self.assertIn("CONTINUOUS_RAIL_BOUND_EXCEEDED",[i["code"] for i in screen(p)["issues"]])
    def test_simultaneous_stall(self):
        p = fixture(); p["rails"][0]["peak_a"] = 2
        self.assertIn("SIMULTANEOUS_STALL_PEAK_BOUND_EXCEEDED",[i["code"] for i in screen(p)["issues"]])
    def test_voltage_interval(self):
        p=fixture();p["rails"][0]["voltage_v"]=[4,5.1]
        self.assertIn("VOLTAGE_RANGE_INCOMPATIBLE",[i["code"] for i in screen(p)["issues"]])
    def test_duplicate_channel_fails(self):
        p=fixture();p["actuators"][1]["channel"]=0
        with self.assertRaises(ValueError):screen(p)
    def test_duplicate_actuator_fails(self):
        p=fixture();p["joints"][1]["actuator"]="a0"
        with self.assertRaises(ValueError):screen(p)
    def test_unknown_rail(self):
        p=fixture();p["actuators"][0]["rail"]="nonexistent"
        with self.assertRaises(ValueError):screen(p)
    def test_missing_scenario_joint(self):
        p=fixture();p["scenarios"][0]["loads"].pop()
        with self.assertRaises(ValueError):screen(p)
    def test_neutral_overstop(self):
        p=fixture();p["joints"][0]["neutral_deg"]=59
        self.assertIn("NEUTRAL_NEAR_STOP",[i["code"] for i in screen(p)["issues"]])
    def test_pose_margin(self):
        p=fixture();p["scenarios"][0]["loads"][0]["angle_deg"]=-58
        self.assertIn("POSE_NEAR_OR_BEYOND_STOP",[i["code"] for i in screen(p)["issues"]])
    def test_missing_calibration_evidence(self):
        p=fixture();p["joints"][0]["evidence"].pop("neutral_deg")
        self.assertEqual("hold_missing_data",screen(p)["status"])
    def test_missing_rail_limits(self):
        p=fixture();p["rails"][0]["peak_a"]=None
        self.assertEqual("hold_missing_data",screen(p)["status"])
    def test_missing_source(self):
        p=fixture();p["actuators"][0]["evidence"]["continuous_nm"]="missing"
        self.assertEqual("hold_missing_data",screen(p)["status"])
    def test_no_logic_review(self):
        p=fixture();p["separate_logic_power_reviewed"]=False
        self.assertEqual("hold_missing_data",screen(p)["status"])
    def test_reject_nan(self):
        p=fixture();p["scenarios"][0]["loads"][0]["current_a"]=float("nan")
        with self.assertRaises(ValueError):screen(p)
    def test_reject_bool(self):
        p=fixture();p["actuators"][0]["stall_a"]=True
        with self.assertRaises(ValueError):screen(p)
    def test_unknown_rail_ratings(self):
        p=fixture();p["rails"][0]["connector_a"]=None
        self.assertEqual("hold_missing_data",screen(p)["status"])
    def test_hypothetical_current(self):
        p=fixture();p["scenarios"][0]["loads"][0]["current_a"]=.7
        self.assertIn("DECLARED_LOAD_EXCEEDS_STALL_CURRENT",[i["code"] for i in screen(p)["issues"]])
    def test_absent_rail_value(self):
        p=fixture();del p["rails"][0]["peak_a"]
        self.assertEqual("hold_missing_data",screen(p)["status"])
    def test_invalid_mapping_type(self):
        p=fixture();p["actuators"][0]["rail"]=[]
        with self.assertRaises(ValueError):screen(p)
    def test_source_not_verified(self):
        p=fixture();p["sources"][0]["kind"]="manufacturer_document"
        r=screen(p);self.assertFalse(r["source_bytes_verified"])
    def test_invalid_digest(self):
        p=fixture();p["sources"][0]["sha256"]="bad"
        with self.assertRaises(ValueError):screen(p)
    def test_fail_precedes_hold(self):
        p=fixture();p["separate_logic_power_reviewed"]=False;p["rails"][0]["voltage_v"]=[4,5]
        self.assertEqual("screen_fail",screen(p)["status"])

if __name__ == "__main__":
    unittest.main()
