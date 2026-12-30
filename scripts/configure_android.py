#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Patch Capacitor-generated Android project with camera permissions, WebChromeClient handler & icons."""

import re
import shutil
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
ANDROID_DIR = BASE_DIR / "mobile" / "android"
ICON_SRC = BASE_DIR / "mobile" / "resources"

MANIFEST_PERMS = [
    '<uses-permission android:name="android.permission.CAMERA" />',
    '<uses-permission android:name="android.permission.VIBRATE" />',
    '<uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />',
    '<uses-permission android:name="android.permission.FLASHLIGHT" />',
    '<uses-feature android:name="android.hardware.camera" android:required="false" />',
    '<uses-feature android:name="android.hardware.camera.autofocus" android:required="false" />',
]


def patch_manifest() -> None:
    manifest = ANDROID_DIR / "app" / "src" / "main" / "AndroidManifest.xml"
    if not manifest.exists():
        raise FileNotFoundError(f"AndroidManifest.xml not found at {manifest}")
    text = manifest.read_text(encoding="utf-8")
    for perm in MANIFEST_PERMS:
        if perm not in text:
            text = text.replace("</manifest>", f"    {perm}\n</manifest>", 1)
    manifest.write_text(text, encoding="utf-8")
    print("Patched AndroidManifest.xml with camera/vibrate/network permissions.")


def patch_main_activity() -> None:
    java_files = list((ANDROID_DIR / "app" / "src" / "main" / "java").rglob("MainActivity.java"))
    if not java_files:
        print("Warning: MainActivity.java not found; skipping WebChromeClient patch.")
        return
    act_path = java_files[0]
    text = act_path.read_text(encoding="utf-8")
    if "onPermissionRequest" in text:
        print("MainActivity.java already contains onPermissionRequest handler.")
        return

    imports = (
        "import android.Manifest;\n"
        "import android.content.pm.PackageManager;\n"
        "import android.os.Bundle;\n"
        "import android.webkit.PermissionRequest;\n"
        "import com.getcapacitor.BridgeWebChromeClient;\n"
        "import androidx.core.app.ActivityCompat;\n"
        "import androidx.core.content.ContextCompat;\n"
    )
    text = re.sub(r"(package\s+[^\n;]+;)", r"\1\n\n" + imports, text, count=1)

    override_body = """
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        if (ContextCompat.checkSelfPermission(this, Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) {
            ActivityCompat.requestPermissions(this, new String[]{Manifest.permission.CAMERA}, 1001);
        }
        if (this.bridge != null && this.bridge.getWebView() != null) {
            this.bridge.getWebView().setWebChromeClient(new BridgeWebChromeClient(this.bridge) {
                @Override
                public void onPermissionRequest(final PermissionRequest request) {
                    runOnUiThread(() -> request.grant(request.getResources()));
                }
            });
        }
    }
"""
    text = re.sub(r"public class MainActivity extends BridgeActivity\s*\{", "public class MainActivity extends BridgeActivity {\n" + override_body, text, count=1)
    act_path.write_text(text, encoding="utf-8")
    print(f"Patched {act_path} with runtime CAMERA & WebView onPermissionRequest.")


def copy_icons() -> None:
    res_dir = ANDROID_DIR / "app" / "src" / "main" / "res"
    mapping = {
        "mipmap-mdpi": "icon-48.png",
        "mipmap-hdpi": "icon-128.png",
        "mipmap-xhdpi": "icon-128.png",
        "mipmap-xxhdpi": "icon-256.png",
        "mipmap-xxxhdpi": "icon-512.png",
    }
    for folder, src_name in mapping.items():
        src = ICON_SRC / src_name
        dest_dir = res_dir / folder
        if src.exists() and dest_dir.exists():
            shutil.copy2(src, dest_dir / "ic_launcher.png")
            shutil.copy2(src, dest_dir / "ic_launcher_round.png")
    print("Copied branded Maseer launcher icons into Android mipmap directories.")


def main() -> None:
    patch_manifest()
    patch_main_activity()
    copy_icons()


if __name__ == "__main__":
    main()
