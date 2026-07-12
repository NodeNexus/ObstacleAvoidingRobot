// ObstacleAvoidingRobot.ino: back up at 20 cm, turn until 35 cm is free, alternate sides.
import { clamp, drawCar, moveCar } from '../kit.js';
const NEAR_CM = 20, CLEAR_CM = 35, BACK_MS = 400, TURN_MS = 350, MAX_TURN_MS = 3000, WIDTH = 240, HEIGHT = 150, PACE = 26;
const BEAM = [-0.42, -0.28, -0.14, 0, 0.14, 0.28, 0.42], REACH = 400;

/** Distance from a point along an angle to the nearest wall or box. */
export function look(x, y, angle, boxes) {
  const dx = Math.sin(angle), dy = -Math.cos(angle);
  let nearest = REACH;
  const hit = (distance) => { if (distance > 0 && distance < nearest) nearest = distance; };
  if (dx) hit(((dx > 0 ? WIDTH : 0) - x) / dx);
  if (dy) hit(((dy > 0 ? HEIGHT : 0) - y) / dy);
  for (const [bx, by, bw, bh] of boxes) {
    const tx = [(bx - x) / dx, (bx + bw - x) / dx].sort((a, b) => a - b), ty = [(by - y) / dy, (by + bh - y) / dy].sort((a, b) => a - b);
    const enter = Math.max(tx[0], ty[0]), leave = Math.min(tx[1], ty[1]);
    if (enter < leave && leave > 0) hit(Math.max(enter, 0.1));
  }
  return nearest;
}

export default {
  speed: 1,
  longestStep: 20,
  moving: true,
  note: 'Click or tap the floor to put down a box, or a box to take it away.',
  controls: [{ type: 'switch', id: 'sensor', label: 'Distance sensor connected', value: true }, { type: 'buttons', id: 'boxes', label: 'The room', items: [['clear', 'Remove all boxes']] }],
  create: () => ({ car: { x: 40, y: 110, angle: 0.9 }, boxes: [[92, 24, 22, 16], [150, 78, 18, 26], [58, 60, 16, 16]], state: 'forward', since: 0, turnLeft: true, left: 0, right: 0, distance: REACH, next: 0, log: [], quietUntil: 0 }),
  step(s, c, dt, now) {
    if (now >= s.next) {
      s.next = now + 60; // three pings take about this long
      const nose = [s.car.x + Math.sin(s.car.angle) * 10, s.car.y - Math.cos(s.car.angle) * 10];
      s.distance = c.sensor ? Math.min(...BEAM.map((offset) => look(...nose, s.car.angle + offset, s.boxes))) : -1;
      decide(s, now);
    }
    moveCar(s.car, s.left * PACE, s.right * PACE, dt);
    s.car.x = clamp(s.car.x, 9, WIDTH - 9);
    s.car.y = clamp(s.car.y, 9, HEIGHT - 9);
    for (const [x, y, w, h] of s.boxes) { // a corner of the car that touches a box slides along it
      const across = [x - 8 - s.car.x, x + w + 8 - s.car.x], down = [y - 8 - s.car.y, y + h + 8 - s.car.y];
      if (across[0] >= 0 || across[1] <= 0 || down[0] >= 0 || down[1] <= 0) continue;
      const nearest = [...across.map((d) => [d, 0]), ...down.map((d) => [0, d])].sort((a, b) => Math.hypot(...a) - Math.hypot(...b))[0];
      s.car.x += nearest[0];
      s.car.y += nearest[1];
    }
  },
  act: { boxes: (s) => { s.boxes = []; } },
  outputs: (s) => [['Distance', s.distance < 0 ? 'no answer' : s.distance >= 100 ? 'free' : `${Math.round(s.distance)} cm`], ['Robot', s.distance < 0 ? 'stopped' : { forward: 'driving', backing: 'backing up', turning: s.turnLeft ? 'turning left' : 'turning right' }[s.state]]],
  mount(stage, { floor, serial }, s) {
    const view = floor(stage, WIDTH, HEIGHT, 'The robot in a room with boxes, seen from above. Click to add or remove a box.');
    const print = serial(stage);
    view.canvas.onclick = (event) => {
      const [x, y] = view.toWorld(event);
      const at = s.boxes.findIndex(([bx, by, w, h]) => x > bx && x < bx + w && y > by && y < by + h);
      if (at >= 0) s.boxes.splice(at, 1);
      else if (Math.hypot(x - s.car.x, y - s.car.y) > 22) s.boxes.push([x - 9, y - 9, 18, 18]);
    };
    return () => {
      while (s.log.length) print(s.log.shift());
      view.draw((g) => {
        g.fillStyle = '#c9ccd1';
        for (const [x, y, w, h] of s.boxes) { g.beginPath(); g.roundRect(x, y, w, h, 2); g.fill(); }
        if (s.distance > 0) {
          const reach = Math.min(s.distance, 60) + 10, { x, y, angle } = s.car;
          g.fillStyle = s.distance <= NEAR_CM ? 'rgba(200,85,61,.25)' : 'rgba(18,19,23,.08)';
          g.beginPath();
          g.moveTo(x, y);
          g.arc(x, y, reach, angle - Math.PI / 2 - 0.42, angle - Math.PI / 2 + 0.42);
          g.fill();
        }
        drawCar(g, s.car, { left: s.left, right: s.right });
      });
    };
  },
};

function decide(s, now) {
  const elapsed = now - s.since;
  const change = (state) => { s.state = state; s.since = now; };
  const drive = (left, right) => { s.left = left; s.right = right; };
  if (s.distance < 0) {
    drive(0, 0);
    if (now >= s.quietUntil) { s.log.push('Distance sensor not answering. Stopped.'); s.quietUntil = now + 500; }
    change('forward');
  } else if (s.state === 'forward') {
    if (s.distance <= NEAR_CM) { s.log.push(`Obstacle at ${Math.floor(s.distance)} cm`); change('backing'); } else drive(1, 1);
  } else if (s.state === 'backing') {
    drive(-1, -1);
    if (elapsed >= BACK_MS) change('turning');
  } else {
    drive(s.turnLeft ? -1 : 1, s.turnLeft ? 1 : -1);
    if ((elapsed >= TURN_MS && s.distance >= CLEAR_CM) || elapsed >= MAX_TURN_MS) { s.turnLeft = !s.turnLeft; change('forward'); }
  }
}
