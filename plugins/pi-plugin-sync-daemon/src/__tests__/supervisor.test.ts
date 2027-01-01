import { describe, expect, it, vi } from "vitest";
import { EventEmitter } from "node:events";
import type { ChildProcess } from "node:child_process";
import { DaemonSupervisor, MAX_CONSECUTIVE_FAILURES } from "../supervisor.js";

/** 假 daemon 进程：kill 即触发 exit（模拟优雅/强杀） */
class FakeChild extends EventEmitter {
  pid = 4242;
  killedWith: string | null = null;
  stdout = new EventEmitter();
  stderr = new EventEmitter();
  kill(signal: NodeJS.Signals): boolean {
    this.killedWith = signal;
    this.emit("exit", null, signal);
    return true;
  }
}

function fakeChild(): ChildProcess {
  return new FakeChild() as unknown as ChildProcess;
}

describe("DaemonSupervisor", () => {
  it("启动后状态 running，stdout/stderr 行转发", async () => {
    const spawns: string[] = [];
    const logs: Array<{ level: string; line: string }> = [];
    const statuses: string[] = [];
    const supervisor = new DaemonSupervisor({
      spawn: (configPath) => {
        spawns.push(configPath);
        const child = fakeChild();
        // launch 现在 await spawn（宿主注入路径为 Promise）：行在监听注册后到达
        setTimeout(() => {
          (child.stdout as EventEmitter).emit("data", "manifest sync done\n");
          (child.stderr as EventEmitter).emit("data", "warn: something\n");
        }, 0);
        return child;
      },
      onLog: (level, line) => logs.push({ level, line }),
      onStatus: (status) => statuses.push(status.state),
    });
    await supervisor.start("C:/cfg/sync-daemon.json");
    expect(spawns).toEqual(["C:/cfg/sync-daemon.json"]);
    expect(statuses).toContain("starting");
    expect(statuses[statuses.length - 1]).toBe("running");
    await new Promise((resolve) => setTimeout(resolve, 5)); // 行在监听注册后到达
    expect(logs).toEqual([
      { level: "info", line: "manifest sync done" },
      { level: "error", line: "warn: something" },
    ]);
    await supervisor.stop();
  });

  it("崩溃后指数退避重启；连续失败超限进入 error 不再重启", async () => {
    vi.useFakeTimers();
    const spawnCalls: number[] = [];
    let child = fakeChild();
    const supervisor = new DaemonSupervisor({
      spawn: () => {
        spawnCalls.push(Date.now());
        child = fakeChild();
        return child;
      },
      onLog: () => {},
      onStatus: () => {},
    });
    await supervisor.start("cfg.json");
    expect(supervisor.status.state).toBe("running");
    // 连续踢出进程：每次 exit 后退避（1s,2s,4s,…）；超过上限进入 error
    for (let i = 0; i <= MAX_CONSECUTIVE_FAILURES; i += 1) {
      child.emit("exit", 1, null);
      await vi.advanceTimersByTimeAsync(60_000);
    }
    expect(supervisor.status.state).toBe("error");
    expect(supervisor.status.restarts).toBeGreaterThanOrEqual(MAX_CONSECUTIVE_FAILURES);
    const spawnCountAfterGiveUp = spawnCalls.length;
    child.emit("exit", 1, null);
    await vi.advanceTimersByTimeAsync(120_000);
    expect(spawnCalls.length).toBe(spawnCountAfterGiveUp);
    vi.useRealTimers();
  });

  it("stop() 后退出不触发退避重启", async () => {
    vi.useFakeTimers();
    const spawns: string[] = [];
    let child = fakeChild();
    const supervisor = new DaemonSupervisor({
      spawn: (configPath) => {
        spawns.push(configPath);
        child = fakeChild();
        return child;
      },
      onLog: () => {},
      onStatus: () => {},
    });
    await supervisor.start("cfg.json");
    await supervisor.stop();
    expect(supervisor.status.state).toBe("stopped");
    child.emit("exit", 0, null);
    await vi.advanceTimersByTimeAsync(120_000);
    expect(spawns).toHaveLength(1);
    vi.useRealTimers();
  });

  it("restart() 立即终止旧进程并重拉；退避定时器不再幽灵拉起（C1 回归）", async () => {
    vi.useFakeTimers();
    const spawns: string[] = [];
    let child = fakeChild();
    const supervisor = new DaemonSupervisor({
      spawn: (configPath) => {
        spawns.push(configPath);
        child = fakeChild();
        return child;
      },
      onLog: () => {},
      onStatus: () => {},
    });
    await supervisor.start("cfg.json");
    await supervisor.restart("cfg-v2.json");
    expect(spawns).toEqual(["cfg.json", "cfg-v2.json"]);
    // guard：推过最长退避窗口，不应再出现新 spawn
    await vi.advanceTimersByTimeAsync(120_000);
    expect(spawns).toEqual(["cfg.json", "cfg-v2.json"]);
    await supervisor.stop();
    vi.useRealTimers();
  });

  it("spawn 抛错进入失败路径（退避重试而非崩溃插件）", async () => {
    vi.useFakeTimers();
    let calls = 0;
    const supervisor = new DaemonSupervisor({
      spawn: () => {
        calls += 1;
        throw new Error("daemon_cli_not_found: x");
      },
      onLog: () => {},
      onStatus: () => {},
    });
    await supervisor.start("cfg.json");
    expect(supervisor.status.state).toBe("restarting");
    await vi.advanceTimersByTimeAsync(1_500);
    expect(calls).toBe(2);
    expect(supervisor.status.state).toBe("restarting");
    vi.useRealTimers();
  });
});

describe("host.spawn.node 注入路径（反向需求 R2）", () => {
  class FakeHostProcess {
    pid = 777;
    private exitHandler: ((info: { code: number | null; signal: string | null }) => void) | undefined;
    outputText = "";
    onExit(handler: (info: { code: number | null; signal: string | null }) => void): void {
      this.exitHandler = handler;
      setTimeout(() => handler({ code: 9, signal: null }), 10);
    }
    output(): Promise<string> {
      return Promise.resolve(this.outputText);
    }
    kill(): Promise<void> {
      this.exitHandler?.({ code: null, signal: "SIGTERM" });
      return Promise.resolve();
    }
  }

  it("异步句柄适配：running → exit 后走失败路径（退避），不崩溃", async () => {
    vi.useFakeTimers();
    const { spawnDaemonViaHost } = await import("../supervisor.js");
    const child = await spawnDaemonViaHost(
      { node: async () => new FakeHostProcess() },
      ["D:/fake/main.js", "run", "--config", "cfg.json"],
      "D:/pkg",
    );
    expect((child as { pid?: number }).pid).toBe(777);
    const supervisor = new DaemonSupervisor({
      spawn: async () => child,
      onLog: () => {},
      onStatus: (status) => {
        if (status.state === "running") expect(status.pid).toBe(777);
      },
    });
    await supervisor.start("cfg.json");
    expect(supervisor.status.state).toBe("running");
    await vi.advanceTimersByTimeAsync(20);
    expect(supervisor.status.state).toBe("restarting");
    await supervisor.stop();
    vi.useRealTimers();
  });

  it("onOutput 透传不抛错（合并 stdout/stderr）", async () => {
    const { spawnDaemonViaHost } = await import("../supervisor.js");
    let exitHandler: ((info: { code: number | null; signal: string | null }) => void) | undefined;
    const child = await spawnDaemonViaHost(
      {
        node: async () => ({
          pid: 1,
          outputText: "boom: daemon crash text",
          output: () => Promise.resolve("boom: daemon crash text"),
          onExit: (handler) => {
            exitHandler = handler;
          },
          kill: () => {
            exitHandler?.({ code: null, signal: "SIGTERM" });
            return Promise.resolve();
          },
        }),
      },
      ["D:/fake/main.js", "run", "--config", "cfg.json"],
      "D:/pkg",
    );
    const supervisor = new DaemonSupervisor({
      spawn: async () => child,
      onLog: () => {},
      onStatus: () => {},
    });
    await supervisor.start("cfg.json");
    expect(supervisor.status.state).toBe("running");
    await supervisor.stop();
    expect(supervisor.status.state).toBe("stopped");
  });
});

describe("daemonRunArgs（宿主契约形状）", () => {
  it("运行参数：run --config <path>", async () => {
    const { daemonRunArgs } = await import("../supervisor.js");
    expect(daemonRunArgs("C:/cfg/sync-daemon.json")).toEqual(["run", "--config", "C:/cfg/sync-daemon.json"]);
  });
});
