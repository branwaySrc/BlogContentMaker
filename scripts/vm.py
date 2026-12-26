"""Run at most one BlogContentMaker task, with an optional external JSON worker."""
import argparse
import json
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def invoke(market, *args, answer=""):
    command = ["node", "scripts/terminal.mjs", *args]
    if market:
        command += ["--market", market]
    result = subprocess.run(command, input=answer.encode(), cwd=ROOT, capture_output=True)
    if not result.stdout:
        raise RuntimeError("Node did not return a task")
    return json.loads(result.stdout)


def run(market=None, worker=None, timeout=180):
    task = invoke(market, "next")
    if task["status"] == "AUTO":
        return invoke(market, "apply", task["id"])
    if task["status"] != "INPUT" or not worker:
        return task
    # The worker is supplied by the operator. A model reply is data, never a command.
    payload = json.dumps(task, ensure_ascii=False, separators=(",", ":")).encode()
    try:
        reply = subprocess.run(worker, cwd=ROOT, input=payload, capture_output=True,
                               check=True, timeout=timeout)
    except (OSError, subprocess.TimeoutExpired, subprocess.CalledProcessError):
        return invoke(market, "block", task["id"], "worker", "Worker unavailable or timed out")
    try:
        answer = reply.stdout.decode("utf-8")
    except UnicodeDecodeError:
        return invoke(market, "block", task["id"], "format", "Expected UTF-8")
    result = invoke(market, "apply", task["id"], answer=answer)
    if result["status"] == "ERROR":
        # No private provider output or untrusted error text in the public state.
        failure = invoke(market, "block", task["id"], "format", "Validate the answer against the current schema")
        failure["detail"] = result["reason"]
        return failure
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("run", choices=["run"])
    parser.add_argument("terminal", choices=["terminal"])
    parser.add_argument("--market")
    parser.add_argument("--timeout", type=int, default=180)
    inputs = parser.add_mutually_exclusive_group()
    inputs.add_argument("--answer", metavar="ID", help="apply stdin to the original task ID")
    inputs.add_argument("--worker", nargs=argparse.REMAINDER, help="command accepting a JSON task on stdin")
    opts = parser.parse_args()
    if opts.timeout <= 0:
        parser.error("--timeout must be positive")
    try:
        if opts.answer:
            output = invoke(opts.market, "apply", opts.answer, answer=sys.stdin.buffer.read().decode("utf-8"))
        else:
            output = run(opts.market, opts.worker, opts.timeout)
    except (ValueError, OSError, RuntimeError) as err:
        output = {"status": "ERROR", "reason": str(err)[:240]}
    sys.stdout.buffer.write((json.dumps(output, ensure_ascii=False, separators=(",", ":")) + "\n").encode())
    return 1 if output["status"] in {"ERROR", "STALE", "BLOCKED"} else 0


if __name__ == "__main__":
    sys.exit(main())
