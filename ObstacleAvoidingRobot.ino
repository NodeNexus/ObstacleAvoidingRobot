/*
 * Arduino obstacle avoiding robot
 * Two continuous-rotation servos and an HC-SR04. Drives until something is
 * close, backs up, turns, and looks again.
 */
#include <Servo.h>

const byte LEFT_SERVO = 5, RIGHT_SERVO = 6, TRIG_PIN = 8, ECHO_PIN = 9;
const int STOP = 90;         // adjust by a degree or two if a wheel creeps
const int SPEED = 60;        // 0-90
const int NEAR_CM = 20;      // start avoiding
const int CLEAR_CM = 35;     // stop turning. Higher than NEAR_CM so it does not dither.
const unsigned long BACK_MS = 400, TURN_MS = 350, MAX_TURN_MS = 3000;

enum State { FORWARD, BACKING, TURNING };
Servo leftWheel, rightWheel;
State state = FORWARD;
unsigned long stateSince = 0;
bool turnLeft = true;

// Speeds run from -90 to 90. The right servo is mounted mirrored.
void drive(int left, int right) {
  leftWheel.write(STOP + left);
  rightWheel.write(STOP - right);
}

// Middle of three readings, in cm. 400 when nothing is in range, -1 if the sensor is missing.
int readDistance() {
  int samples[3];
  for (int &sample : samples) {
    digitalWrite(TRIG_PIN, LOW);
    delayMicroseconds(2);
    digitalWrite(TRIG_PIN, HIGH);
    delayMicroseconds(10);
    digitalWrite(TRIG_PIN, LOW);
    // A working sensor always raises ECHO within a millisecond, even with nothing in front of it.
    const unsigned long start = micros();
    while (digitalRead(ECHO_PIN) == LOW)
      if (micros() - start > 3000) return -1;
    const unsigned long rise = micros();
    while (digitalRead(ECHO_PIN) == HIGH && micros() - rise < 24000) {}
    const unsigned long echo = micros() - rise;
    sample = echo >= 24000 ? 400 : echo / 58;
    delay(15);
  }
  return max(min(samples[0], samples[1]), min(max(samples[0], samples[1]), samples[2]));
}

void changeState(State next) {
  state = next;
  stateSince = millis();
}

void setup() {
  Serial.begin(9600);
  pinMode(TRIG_PIN, OUTPUT);
  pinMode(ECHO_PIN, INPUT);
  leftWheel.attach(LEFT_SERVO);
  rightWheel.attach(RIGHT_SERVO);
  drive(0, 0);
  delay(2000);  // time to put it down
}

void loop() {
  const int distance = readDistance();
  const unsigned long elapsed = millis() - stateSince;
  if (distance < 0) {
    drive(0, 0);
    Serial.println(F("Distance sensor not answering. Stopped."));
    delay(500);
    changeState(FORWARD);
    return;
  }

  if (state == FORWARD) {
    if (distance <= NEAR_CM) {
      Serial.print(F("Obstacle at "));
      Serial.print(distance);
      Serial.println(F(" cm"));
      changeState(BACKING);
    } else {
      drive(SPEED, SPEED);
    }
  } else if (state == BACKING) {
    drive(-SPEED, -SPEED);
    if (elapsed >= BACK_MS) changeState(TURNING);
  } else {
    drive(turnLeft ? -SPEED : SPEED, turnLeft ? SPEED : -SPEED);
    if ((elapsed >= TURN_MS && distance >= CLEAR_CM) || elapsed >= MAX_TURN_MS) {
      turnLeft = !turnLeft;  // alternate, so a corner does not trap it
      changeState(FORWARD);
    }
  }
}
