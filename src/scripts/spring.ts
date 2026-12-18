// One step of a spring: a value and the speed it is changing at, drawn toward
// a goal over dt seconds. `damp` is 1 for no bounce and less for some.
export const spring = (value: number, speed: number, goal: number, stiff: number, damp: number, dt: number): [number, number] => {
	speed += ((goal - value) * stiff - speed * 2 * damp * Math.sqrt(stiff)) * dt;
	return [value + speed * dt, speed];
};
