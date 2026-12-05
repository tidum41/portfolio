import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as uiSound from "../../lib/uiSound.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "../..");

function measureRmsAndLoopedLufs(filePath) {
  const rmsOut = execFileSync(
    "/usr/bin/ffmpeg",
    ["-nostats", "-i", filePath, "-af", "astats=metadata=0:reset=0", "-f", "null", "-"],
    { encoding: "utf8", stdio: ["pipe", "pipe", "pipe"] }
  );
  // ffmpeg prints diagnostics to stderr; capture via spawnSync or combined shell if needed
  return rmsOut;
}

function measureWithFfmpeg(filePath) {
  const res = execFileSync(
    "/bin/bash",
    [
      "-lc",
      `/usr/bin/ffmpeg -nostats -i "${filePath}" -af "astats=metadata=0:reset=0" -f null - 2>&1; echo "LOOP_START"; /usr/bin/ffmpeg -nostats -stream_loop 50 -i "${filePath}" -t 3.0 -af "ebur128=peak=true" -f null - 2>&1 | tail -n 15`,
    ],
    { encoding: "utf8" }
  );
  const rmsMatch = res.match(/RMS level dB:\s*(-?\d+(?:\.\d+)?)/);
  const loopPart = res.split("LOOP_START")[1] ?? "";
  const lufsMatch = loopPart.match(/I:\s*(-?\d+(?:\.\d+)?)\s*LUFS/);
  const peakMatch = loopPart.match(/Peak:\s*(-?\d+(?:\.\d+)?)\s*dBFS/);
  return {
    rmsDb: rmsMatch ? parseFloat(rmsMatch[1]) : NaN,
    loopedLufs: lufsMatch ? parseFloat(lufsMatch[1]) : NaN,
    truePeakDbfs: peakMatch ? parseFloat(peakMatch[1]) : NaN,
  };
}

describe("Cancel vs Confirm effective perceived loudness", () => {
  it("cancel effective RMS and LUFS match confirm within 0.5 dB", () => {
    const gainMap = uiSound.UI_GAIN;
    assert.ok(gainMap, "UI_GAIN must be exported from lib/uiSound.ts");
    assert.equal(gainMap.confirm, 1.0, "UI_GAIN.confirm must remain 1.0");

    const masterVol = uiSound.getUiSoundMaster().volume;
    const confirmFile = path.join(repoRoot, "public/audio/ui/snd-option.mp3");
    const cancelFile = path.join(repoRoot, "public/audio/ui/snd-cancel.mp3");

    const confirmStats = measureWithFfmpeg(confirmFile);
    const cancelStats = measureWithFfmpeg(cancelFile);

    const confirmGainDb = 20 * Math.log10(Math.min(1, masterVol * gainMap.confirm));
    const cancelGainDb = 20 * Math.log10(Math.min(1, masterVol * gainMap.cancel));

    const effConfirmRms = confirmStats.rmsDb + confirmGainDb;
    const effCancelRms = cancelStats.rmsDb + cancelGainDb;
    const effConfirmLufs = confirmStats.loopedLufs + confirmGainDb;
    const effCancelLufs = cancelStats.loopedLufs + cancelGainDb;

    console.log("Loudness check:", {
      masterVol,
      confirmGain: gainMap.confirm,
      cancelGain: gainMap.cancel,
      effConfirmRms: Number(effConfirmRms.toFixed(2)),
      effCancelRms: Number(effCancelRms.toFixed(2)),
      rmsDiffDb: Number((effCancelRms - effConfirmRms).toFixed(2)),
      effConfirmLufs: Number(effConfirmLufs.toFixed(2)),
      effCancelLufs: Number(effCancelLufs.toFixed(2)),
      lufsDiffDb: Number((effCancelLufs - effConfirmLufs).toFixed(2)),
    });

    assert.ok(
      Math.abs(effCancelRms - effConfirmRms) <= 0.5,
      `Effective cancel RMS (${effCancelRms.toFixed(2)} dB) must match confirm (${effConfirmRms.toFixed(2)} dB) within 0.5 dB`
    );
    assert.ok(
      Math.abs(effCancelLufs - effConfirmLufs) <= 0.5,
      `Effective cancel LUFS (${effCancelLufs.toFixed(2)} LUFS) must match confirm (${effConfirmLufs.toFixed(2)} LUFS) within 0.5 LU`
    );
  });
});
