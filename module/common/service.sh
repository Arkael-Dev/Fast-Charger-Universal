#!/system/bin/sh
MODDIR=${0%/*}
TARGET_DIR="/data/adb/FastCharger"
MODULES="/data/adb/modules/"
# Sleep for a brief moment before starting
sleep 5
$MODDIR/sellscript 2>/dev/null
# Telegram: @arqzey
# Fast Charger Universal

while [ -z "$(resetprop sys.boot_completed)" ]; do
    sleep 5
done