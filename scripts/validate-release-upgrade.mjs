import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync,
  renameSync, writeFileSync,
} from "node:fs";
import { homedir, tmpdir } from "node:os";
import { dirname, join } from "node:path";

const repository = "ChoiGyber/Mymux";
assert.equal(process.env.GITHUB_ACTIONS, "true", "Run only on a GitHub Actions runner.");
assert.equal(process.env.RUNNER_ENVIRONMENT, "github-hosted", "Run only on a disposable runner.");
const directory = mkdtempSync(join(process.env.RUNNER_TEMP || tmpdir(), "mymux-upgrade-"));
const { GH_TOKEN, GITHUB_TOKEN, ACTIONS_RUNTIME_TOKEN, ACTIONS_ID_TOKEN_REQUEST_TOKEN, ...processEnv } = process.env;

function run(command, args, options = {}) {
  const result = spawnSync(command, args, {
    encoding: "utf8",
    timeout: 120000,
    maxBuffer: 16 * 1024 * 1024,
    env: command === "gh" ? { ...processEnv, GH_TOKEN } : processEnv,
    ...options,
  });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(`${command} exited ${result.status}\n${result.stdout ?? ""}\n${result.stderr ?? ""}`);
  }
  return result.stdout?.trim();
}

function sha256(file) {
  return "sha256:" + createHash("sha256").update(readFileSync(file)).digest("hex");
}

function fetchRelease(version) {
  const tag = "v" + version;
  const release = JSON.parse(run("gh", ["release", "view", tag, "-R", repository,
    "--json", "tagName,isDraft,isPrerelease,assets"]));
  assert.equal(release.tagName, tag);
  assert.equal(release.isPrerelease, false);
  if (version === "0.3.18") assert.equal(release.isDraft, false);
  const dest = join(directory, tag);
  mkdirSync(dest);
  return {
    version,
    download(name) {
      const asset = release.assets.find(item => item.name === name);
      assert.match(asset?.digest ?? "", /^sha256:[a-f0-9]{64}$/, `Missing GitHub digest for ${tag}/${name}`);
      assert.equal(asset.state, "uploaded");
      const file = join(dest, name);
      if (!existsSync(file)) run("gh", ["release", "download", tag, "-R", repository, "-p", name, "-D", dest]);
      assert.equal(sha256(file), asset.digest, `GitHub digest mismatch for ${tag}/${name}`);
      return file;
    },
  };
}

function validateFeed(release, keys, asset) {
  const manifest = JSON.parse(readFileSync(release.download("latest.json"), "utf8"));
  assert.equal(manifest.version, release.version);
  for (const name of keys) {
    const item = manifest.platforms[name];
    assert.equal(item?.url, `https://github.com/${repository}/releases/download/v${release.version}/${asset}`);
    assert.match(item.signature, /^[A-Za-z0-9+/]+={0,2}$/);
    assert.ok(Buffer.from(item.signature, "base64").toString("utf8").includes("trusted comment:"));
  }
}

const configBase = {
  darwin: join(homedir(), "Library", "Application Support"),
  linux: process.env.XDG_CONFIG_HOME || join(homedir(), ".config"),
  win32: process.env.APPDATA,
}[process.platform];
const seed = {
  [join(homedir(), ".mycli", "session.json")]: {
    version: 2,
    tabs: [{ kind: "local", label: "Upgrade validation terminal", cwd: homedir(), sessionKey: "upgrade-validation" }],
  },
  [join(configBase, "com.mycli.desktop", ".window-state.json")]: {
    main: {
      width: 1064, height: 714, x: 32, y: 32, prev_x: 32, prev_y: 32,
      maximized: false, visible: true, decorated: true, fullscreen: false,
    },
  },
};

function seedUserState() {
  for (const [path, content] of Object.entries(seed)) {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, JSON.stringify(content), { flag: "wx" });
  }
}

function checkUserState() {
  for (const [path, expected] of Object.entries(seed)) {
    assert.deepEqual(JSON.parse(readFileSync(path, "utf8")), expected, "Upgrade changed saved Mymux state");
  }
}

function installWindows(release) {
  const name = `Mymux_${release.version}_x64-setup.exe`;
  validateFeed(release, ["windows-x86_64", "windows-x86_64-nsis"], name);
  run(release.download(name), ["/S"], { timeout: 180000, windowsHide: true });
  const app = join(process.env.LOCALAPPDATA, "Mymux", "Mymux.exe");
  assert.ok(existsSync(app), "NSIS did not install the application");
  const version = run("pwsh", ["-NoProfile", "-Command",
    "(Get-Item -LiteralPath $env:MYMUX_VALIDATION_EXE).VersionInfo.ProductVersion"],
  { env: { ...processEnv, MYMUX_VALIDATION_EXE: app } });
  assert.ok([release.version, release.version + ".0"].includes(version), `Unexpected installed PE version ${version}`);
  console.log(`Windows NSIS installed ${version}`);
}

function installDebian(release) {
  const name = `Mymux_${release.version}_amd64.deb`;
  validateFeed(release, ["linux-x86_64-deb"], name);
  const installer = release.download(name);
  const packageName = run("dpkg-deb", ["-f", installer, "Package"]);
  assert.equal(packageName, "mymux");
  run("sudo", ["apt-get", "install", "-y", installer], { timeout: 240000 });
  const version = run("dpkg-query", ["--show", "--showformat=${Version}", packageName]);
  assert.equal(version, release.version);
  console.log(`Debian package manager installed ${version}`);
}

function installAppImage(release) {
  const name = `Mymux_${release.version}_amd64.AppImage`;
  validateFeed(release, ["linux-x86_64", "linux-x86_64-appimage"], name);
  const asset = release.download(name);
  const app = join(directory, "Mymux.AppImage");
  const incoming = app + ".incoming";
  copyFileSync(asset, incoming);
  chmodSync(incoming, 0o755);
  renameSync(incoming, app);
  assert.equal(sha256(app), sha256(asset));
  const extract = join(directory, "appimage-" + release.version);
  mkdirSync(extract);
  run(app, ["--appimage-extract"], { cwd: extract });
  assert.ok(existsSync(join(extract, "squashfs-root", "AppRun")));
  console.log(`AppImage ${release.version} installed at the same path and unpacked`);
}

function unpackMacUpdater(release) {
  validateFeed(release,
    ["darwin-aarch64", "darwin-x86_64", "darwin-aarch64-app", "darwin-x86_64-app"],
    "Mymux.app.tar.gz");
  const archive = release.download("Mymux.app.tar.gz");
  const unpacked = join(directory, "macos-updater-" + release.version);
  mkdirSync(unpacked);
  run("tar", ["-xzf", archive, "-C", unpacked]);
  return join(unpacked, "Mymux.app");
}

function replaceMacBundle(source, app) {
  const incoming = app + ".incoming";
  run("ditto", [source, incoming]);
  if (existsSync(app)) renameSync(app, app + ".previous");
  renameSync(incoming, app);
}

function checkMacBundle(release, app) {
  const version = run("/usr/libexec/PlistBuddy", ["-c", "Print :CFBundleShortVersionString",
    join(app, "Contents", "Info.plist")]);
  assert.equal(version, release.version);
  run("codesign", ["--verify", "--deep", "--strict", app]);
  const archs = run("lipo", ["-archs", join(app, "Contents", "MacOS", "Mymux")]).split(/\s+/);
  assert.deepEqual(archs.sort(), ["arm64", "x86_64"]);
}

function installMacImage(release) {
  const image = release.download(`Mymux_${release.version}_universal.dmg`);
  const mount = join(directory, "volume-" + release.version);
  const app = join(directory, "Applications", "Mymux.app");
  mkdirSync(mount);
  mkdirSync(dirname(app), { recursive: true });
  run("hdiutil", ["attach", "-readonly", "-nobrowse", "-mountpoint", mount, image]);
  try {
    replaceMacBundle(join(mount, "Mymux.app"), app);
  } finally {
    run("hdiutil", ["detach", mount], { timeout: 60000 });
  }
  checkMacBundle(release, app);
  console.log(`macOS universal DMG installed ${release.version}`);
}

function installMacUpdaterArchive(release) {
  const app = join(directory, "UpdaterInstall", "Mymux.app");
  mkdirSync(dirname(app), { recursive: true });
  replaceMacBundle(unpackMacUpdater(release), app);
  checkMacBundle(release, app);
  console.log(`macOS updater archive installed ${release.version}`);
}

function verifyUpgrade(previous, next, install) {
  install(previous);
  install(next);
  checkUserState();
}

try {
  const previous = fetchRelease("0.3.18");
  const next = fetchRelease("0.3.19");
  if (process.platform === "win32") {
    installWindows(previous);
    seedUserState();
    installWindows(next);
    checkUserState();
  } else if (process.platform === "linux") {
    run("sudo", ["apt-get", "update"], { timeout: 180000 });
    installDebian(previous);
    seedUserState();
    installDebian(next);
    checkUserState();
    verifyUpgrade(previous, next, installAppImage);
  } else if (process.platform === "darwin") {
    installMacImage(previous);
    seedUserState();
    installMacImage(next);
    checkUserState();
    verifyUpgrade(previous, next, installMacUpdaterArchive);
  } else {
    throw new Error(`Unsupported runner ${process.platform}`);
  }
  console.log("Saved session and window settings survived the upgrade.");
} catch (error) {
  console.error("Isolated upgrade verification failed:", error.message);
  process.exitCode = 1;
}
