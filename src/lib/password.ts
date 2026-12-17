export function generatePassword() {
  const words = ["pausa", "mate", "sol", "brisa", "palta", "ritmo", "calma", "vuelo"];
  const w = words[Math.floor(Math.random() * words.length)];
  return `${w}-${Math.floor(1000 + Math.random() * 9000)}-${Math.random().toString(36).slice(2, 5)}`;
}
