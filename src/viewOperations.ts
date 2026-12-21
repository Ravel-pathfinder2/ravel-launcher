/** Serialize native view creation, resizing and closing, including cancellation during creation. */
export class ViewOperations {
  private opening: Promise<void> | null = null;
  private resizing: Promise<void> | null = null;
  private closing = false;

  open(action: () => Promise<void>): Promise<void> | null {
    if (this.opening || this.resizing || this.closing) return null;
    const pending = Promise.resolve().then(action);
    this.opening = pending;
    const clear = () => { if (this.opening === pending) this.opening = null; };
    void pending.then(clear, clear);
    return pending;
  }

  resize(action: () => Promise<void>): Promise<void> | null {
    if (this.opening || this.resizing || this.closing) return null;
    const pending = Promise.resolve().then(action);
    this.resizing = pending;
    const clear = () => { if (this.resizing === pending) this.resizing = null; };
    void pending.then(clear, clear);
    return pending;
  }

  close(action: () => Promise<void>): Promise<void> | null {
    if (this.closing) return null;
    this.closing = true;
    const pending = this.opening ?? this.resizing;
    // Opening or resizing can fail; still attempt the authorized close to restore local UI.
    return Promise.resolve(pending).catch(() => {}).then(action).finally(() => { this.closing = false; });
  }
}

