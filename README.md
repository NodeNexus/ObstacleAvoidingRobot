# Obstacle avoiding robot

Drives until something is in the way, backs up, turns, and looks again before it moves on.

**[Try it in your browser](https://nodenexus.github.io/ObstacleAvoidingRobot/)**

[![Obstacle avoiding robot, shown in its browser demo](https://nodenexus.github.io/ObstacleAvoidingRobot/preview.png)](https://nodenexus.github.io/ObstacleAvoidingRobot/)

## What it does

- Backs away from anything closer than 20 cm.
- Keeps turning until it sees 35 cm of free space.
- Turns left and right in turn, so a corner does not trap it.
- Takes the middle of three distance readings, which hides stray echoes.
- Stops when the distance sensor is not answering, instead of driving blind.

## Parts

- Arduino Uno
- HC-SR04 ultrasonic sensor
- Two continuous-rotation servos with wheels
- Chassis with a caster wheel
- 5 V supply that can drive both servos

## Wiring

| Part | Pin | Board |
|---|---|---|
| Left servo | signal | D5 |
| Right servo | signal | D6 |
| HC-SR04 | TRIG | D8 |
| HC-SR04 | ECHO | D9 |

Power the servos from the 5 V supply, not from the Arduino's pin. Join the grounds.

## Build it

1. Open `ObstacleAvoidingRobot.ino` in the Arduino IDE, choose the board **Arduino Uno** and upload.
2. If a wheel creeps when the robot should stand still, change `STOP` by a degree or two.

Libraries, from the Arduino Library Manager: Servo 1.3.0.

## Settings

At the top of `ObstacleAvoidingRobot.ino`:

| Setting | Default | What it does |
|---|---|---|
| `NEAR_CM`, `CLEAR_CM` | 20, 35 | Distance that starts and ends avoiding. |
| `SPEED` | 60 | Servo speed, 0 to 90. |
| `MAX_TURN_MS` | 3000 | Gives up turning after this long and tries driving. |

## Tested

The sketch compiles for the **Arduino Uno** (arduino:avr 1.8.8), and GitHub compiles it again on every push. The code was rewritten in December 2026 and has not run on a real board since. Check the wiring and try it without a load first.

## Good to know

- Ultrasound misses soft or slanted surfaces, thin chair legs, and anything below or above the sensor.

## Licence

[MIT](LICENSE)
