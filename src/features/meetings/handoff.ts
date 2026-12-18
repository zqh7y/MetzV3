// The sentence typed on the main screen, handed to New meeting in memory, never in the address: a
// forwarded link can't write a meeting. New meeting reads it while it draws and forgets it once it
// shows (a draw React throws away and starts again, as the web build's screens can, must still find
// it), so it is used once.
let pending: string | null = null;

export function handOver(sentence: string): void {
  pending = sentence;
}

export function handedOver(): string | null {
  return pending;
}

export function forgetHandedOver(): void {
  pending = null;
}
