interface Job {
  priority: number;
  start: (signal: AbortSignal) => Promise<void>;
  controller: AbortController;
}

export class RenderQueue {
  private pending: Job[] = [];
  private running = new Set<Job>();
  private scheduled = false;

  enqueue(priority: number, start: Job["start"]) {
    const job: Job = { priority, start, controller: new AbortController() };
    this.pending.push(job);
    this.schedule();
    return {
      cancel: () => {
        job.controller.abort();
        const index = this.pending.indexOf(job);
        if (index >= 0) this.pending.splice(index, 1);
      },
      prioritize: (value: number) => {
        job.priority = value;
      },
    };
  }

  private schedule() {
    if (this.scheduled) return;
    this.scheduled = true;
    // Let sibling effects enqueue visible work before taking the first slot.
    queueMicrotask(() => {
      this.scheduled = false;
      this.pending.sort((a, b) => a.priority - b.priority);
      while (this.running.size < 2 && this.pending.length) {
        const job = this.pending.shift()!;
        this.running.add(job);
        const finish = () => {
          this.running.delete(job);
          this.schedule();
        };
        // A failed job still releases its slot. The page owns error presentation.
        void job.start(job.controller.signal).then(finish, finish);
      }
    });
  }
}
