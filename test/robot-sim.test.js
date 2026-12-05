const test = require('node:test');
const assert = require('node:assert/strict');
const { createRobot, stepRobot } = require('../robot-sim.js');

const config = { pwm: 120, kp: .07, kd: .08, maxWheelSpeedCmS: 60, wheelbaseCm: 16, sensorSpanCm: 12, robotSizeCm: 20, pathWidthCm: 23 };

test('a centered robot follows a straight line with equal wheel commands', () => {
  const robot = createRobot([{ x: 0, y: 0 }, { x: 400, y: 0 }], 25);
  for (let index = 0; index < 250 && !robot.complete; index += 1) stepRobot(robot, config, .02);
  assert.equal(robot.complete, true);
  assert.equal(robot.lineLost, false);
  assert.equal(robot.leftPwm, 120);
  assert.equal(robot.rightPwm, 120);
  assert.ok(Math.abs(robot.y) < .01);
});

test('PD correction steers a displaced robot toward the line and respects PWM limits', () => {
  const robot = createRobot([{ x: 0, y: 0 }, { x: 400, y: 0 }], 25);
  robot.y = -3;
  stepRobot(robot, config, .02);
  assert.ok(robot.leftPwm > robot.rightPwm);
  assert.ok(robot.heading > 0);
  assert.ok(Math.abs(robot.leftPwm) <= 255 && Math.abs(robot.rightPwm) <= 255);
});

test('sensor preview reports when the line is beyond the white path', () => {
  const robot = createRobot([{ x: 0, y: 0 }, { x: 400, y: 0 }], 25);
  robot.y = 15;
  stepRobot(robot, config, .02);
  assert.equal(robot.lineLost, true);
});
