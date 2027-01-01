# Evidence screen: actuator, rail and joint review (candidate only)

Independent, finite, standard-library Python module for an authorized **civilian
robot study**. It extends the consultative mechanics work in PR #23, which
checks bounding boxes, grouped stall currents, and static loading relative to
stall torque. It does not duplicate the catalog/cover/geometry proposals in
PRs #24–27, and does not assume that private R73 or other candidate overlays are
available remotely. No existing repository files are modified.

## Sources

- [ROBOTIS XM430-W350 e-manual](https://emanual.robotis.com/docs/en/dxl/x/xm430-w350/):
  momentary stall torque is not continuous output; use independently reviewed
  performance information, not an inferred fraction.
- [Petoi Nybble joint mapping](https://docs.petoi.com/petoi-robot-joint-index/joint-pins-on-nyboard/nybble):
  semantic joint index is not the controller's PWM pin number.
- [Petoi Bittle joint calibrator](https://docs.petoi.com/desktop-app/joint-calibrator/bittle-bittle-x)
  and [joint calibration](https://docs.petoi.com/joint-calibration): mounting
  alignment, zero posture and calibration matter independently of shape.
- [Adafruit servo power design notes](https://learn.adafruit.com/adafruit-16-channel-pwm-servo-hat-for-raspberry-pi/powering-servos):
  simultaneous actuator loads can cause supply dips and logic resets; separate
  logic and actuator power review is required.
- [Otto DIY biped design](https://www.ottodiy.com/blog/bipeds) and
  [Disney Research, character biped design/control](https://la.disneyresearch.com/publication/design-and-control-of-a-bipedal-robotic-character/):
  biped contact/stability and character motion depend on actual mechanical and
  dynamic constraints, which this static screen deliberately does not establish.

These sources inform requirements, not CAD replication, motor selection or
ratings for any specific private model. No third-party assets or source code.

## Behavior

`screen(plan)` takes explicit source references, rails, a one-to-one actuator /
joint relation, and declared complete pose-load scenarios. Units: degrees, volts,
amperes, N·m. Evidence references are caller declarations with digest and source
kind: digest syntax is checked, **not** external source bytes or authenticity.

- Check the entire declared rail voltage interval against each actuator's
  voltage interval; reject duplicate controller/channel and actuator/joint
  identities. Check neutral and scenario angles with declared clearance.
- Compare declared torque demand times caller-provided factor with explicitly
  reviewed continuous torque. Missing continuous rating causes HOLD; stall
  rating alone is never accepted.
- Compare declared summed scenario current times factor with continuous rail
  and connector ratings. Screen an all-stall upper bound separately against
  declared rail peak capacity, without claiming to estimate normal current.
- Mark missing provenance, logic supply/return-path review or ratings as HOLD.
  A demonstrated mismatch takes precedence over a HOLD.
- All physical, firmware, manufacturing, hardware-execution allow flags are
  always false. `screen_pass_only` is not engineering certification.

The module never opens files, performs I/O, trains, powers, wires, fabricates
or controls any physical device. It does not certify upstream combined
supplies, wiring, thermal behavior, real torque, contact forces, motion,
collision avoidance, or dynamic stability. The verified private CAD/BOM must be
provided and reviewed independently before using the screen for either model.
Do not energize from a pass result.

## Tests

From this directory: `python -B -m unittest -v`.
Two inventory sizes (4 and 7 virtual actuators) are deliberately arbitrary
fixtures, not actual Cat or Duck inventories. Negative tests cover load below
stall but above continuous torque, insufficient current, incompatible voltage,
missing evidence, duplicate mappings, missing scenario joints, invalid numbers,
and prevention of authorization; no real motor or private data is used.

Local integration is HOLD until desktop reconnects. The remote candidate can
be published only on a separate branch after reviewing the current remote
head and coordinating a serial publication.
