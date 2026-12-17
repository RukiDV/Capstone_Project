// A new random seed for a free play run. The game itself only ever gets a seed
// and uses createRandom(seed), so the run can be repeated with the same number.
// crypto.getRandomValues is built into browsers and Node.
export function createRunSeed(): number {
  const numbers = new Uint32Array(1); // a list with room for exactly one 32 bit number
  crypto.getRandomValues(numbers); // fills the list with a random number
  return numbers[0];
}
