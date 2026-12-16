#!/system/bin/sh
# ============================================
# UNIVERSAL FAST CHARGER - ACTION SCRIPT
# Task : OPEN WEBUI MONITOR ONLY
# Developer : @arqzey
# ============================================

MODDIR=${0%/*}
TARGET_DIR="/data/adb/FastCharger"
MODULES="/data/adb/modules/"

# =========================
# WAIT BOOT COMPLETE
# =========================
while [ -z "$(resetprop sys.boot_completed)" ]; do
    sleep 5
done

sleep 10

# =========================
# LAUNCH WEBUI MONITOR
# =========================

# Check KSUWebUI
pm path io.github.a13e300.ksuwebui > /dev/null 2>&1 && {
    echo "- Opening Fast Charge Monitor..."
    am start -n "io.github.a13e300.ksuwebui/.WebUIActivity" -e id "FastCharger"
    exit 0
}

# Check MMRL WebUI X
pm path com.dergoogler.mmrl.wx > /dev/null 2>&1 && {
    echo "- Opening Fast Charge Monitor..."
    am start -n "com.dergoogler.mmrl.wx/.ui.activity.webui.WebUIActivity" -e MOD_ID "FastCharger"
    exit 0
}

# =========================
# IF WEBUI NOT INSTALLED
# =========================
echo "[!] WebUI not found!"
echo "[!] Install KSUWebUI or MMRL"