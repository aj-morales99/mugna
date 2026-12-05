(function exposeRobotSimulation(root, factory) {
  const simulation = factory();
  if (typeof module === 'object' && module.exports) module.exports = simulation;
  if (root) root.LineRobotSimulation = simulation;
})(typeof window !== 'undefined' ? window : globalThis, function createRobotSimulation() {
  const clamp = (value, low, high) => Math.max(low, Math.min(high, value));

  function routeSegments(points) {
    let progress = 0;
    return points.slice(1).map((end, index) => {
      const start = points[index];
      const length = Math.hypot(end.x - start.x, end.y - start.y);
      const segment = { start, end, length, progress };
      progress += length;
      return segment;
    });
  }

  function nearestPoint(segments, x, y, minProgress = -Infinity, maxProgress = Infinity) {
    let best = null;
    for (const segment of segments) {
      if (segment.progress > maxProgress || segment.progress + segment.length < minProgress) continue;
      const dx = segment.end.x - segment.start.x;
      const dy = segment.end.y - segment.start.y;
      const ratio = segment.length ? clamp(((x - segment.start.x) * dx + (y - segment.start.y) * dy) / (segment.length ** 2), 0, 1) : 0;
      const pointX = segment.start.x + ratio * dx;
      const pointY = segment.start.y + ratio * dy;
      const distance = Math.hypot(x - pointX, y - pointY);
      if (!best || distance < best.distance) best = { x: pointX, y: pointY, distance, progress: segment.progress + ratio * segment.length };
    }
    return best;
  }

  function createRobot(routePoints, tileSizeCm) {
    const points = routePoints.map((point) => ({ x: point.x * tileSizeCm / 100, y: point.y * tileSizeCm / 100 }));
    const segments = routeSegments(points);
    const first = segments[0];
    if (!first) return null;
    return {
      x: first.start.x, y: first.start.y,
      heading: Math.atan2(first.end.y - first.start.y, first.end.x - first.start.x),
      progressCm: 0, distanceCm: segments.at(-1).progress + segments.at(-1).length,
      lastError: 0, error: 0, leftPwm: 0, rightPwm: 0, lateralCm: 0,
      lineLost: false, complete: false, segments
    };
  }

  function stepRobot(robot, config, dtSeconds) {
    if (robot.complete || robot.lineLost) return robot;
    const sensorForwardCm = Math.min(8, config.robotSizeCm * .35);
    const sensorX = robot.x + Math.cos(robot.heading) * sensorForwardCm;
    const sensorY = robot.y + Math.sin(robot.heading) * sensorForwardCm;
    const nearby = nearestPoint(robot.segments, sensorX, sensorY, robot.progressCm - 12, robot.progressCm + 45)
      || nearestPoint(robot.segments, sensorX, sensorY);
    const toLineX = nearby.x - sensorX;
    const toLineY = nearby.y - sensorY;
    const leftOffsetCm = Math.sin(robot.heading) * toLineX - Math.cos(robot.heading) * toLineY;
    const error = clamp(-leftOffsetCm / (config.sensorSpanCm / 2) * 7500, -7500, 7500);
    const correction = Math.trunc(config.kp * error + config.kd * (error - robot.lastError));
    robot.leftPwm = clamp(config.pwm + correction, -255, 255);
    robot.rightPwm = clamp(config.pwm - correction, -255, 255);
    robot.lastError = error;
    robot.error = error;
    robot.lateralCm = nearby.distance;
    const leftSpeed = robot.leftPwm / 255 * config.maxWheelSpeedCmS;
    const rightSpeed = robot.rightPwm / 255 * config.maxWheelSpeedCmS;
    const speed = (leftSpeed + rightSpeed) / 2;
    robot.heading += (leftSpeed - rightSpeed) / config.wheelbaseCm * dtSeconds;
    robot.x += Math.cos(robot.heading) * speed * dtSeconds;
    robot.y += Math.sin(robot.heading) * speed * dtSeconds;
    const onRoute = nearestPoint(robot.segments, robot.x, robot.y, robot.progressCm - 12, robot.progressCm + 45)
      || nearestPoint(robot.segments, robot.x, robot.y);
    robot.progressCm = Math.max(robot.progressCm, onRoute.progress);
    robot.lineLost = nearby.distance > config.pathWidthCm / 2;
    robot.complete = robot.progressCm >= robot.distanceCm - 1 && onRoute.distance <= config.pathWidthCm / 2;
    return robot;
  }

  return { createRobot, stepRobot, nearestPoint };
});
