// The keyboard. Reports which lane went down or up, and the exact moment it happened.
export class Input {
  readonly down = [false, false, false, false];
  private physical = new Set<string>();

  constructor(
    private keys: () => string[],
    private onPress: (lane: number, at: number) => void,
    private onRelease: (lane: number, at: number) => void,
    private active: () => boolean
  ) {
    window.addEventListener('keydown', (e) => {
      const lane = this.keys().indexOf(e.code);
      if (lane < 0 || !this.active() || (e.ctrlKey && !e.code.startsWith('Control')) || e.metaKey) return;
      e.preventDefault(); // so Space or arrows don't scroll or press buttons
      if (e.repeat || this.down[lane]) return;
      this.down[lane] = true;
      this.physical.add(e.code);
      this.onPress(lane, e.timeStamp);
    });
    window.addEventListener('keyup', (e) => {
      if (!this.physical.delete(e.code)) return;
      const lane = this.keys().indexOf(e.code);
      if (lane >= 0 && this.down[lane]) {
        this.down[lane] = false;
        this.onRelease(lane, e.timeStamp);
      }
    });
  }

  // When the window loses focus we would never hear the key come back up.
  letGo() {
    this.physical.clear();
    this.down.fill(false);
  }
}
