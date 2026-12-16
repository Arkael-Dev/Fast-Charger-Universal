#!/system/bin/sh
# ============================================
# UNIVERSAL FAST CHARGER - INSTALL SCRIPT
# Developer : @arqzey
# ============================================

SKIPMOUNT=false
PROPFILE=true
POSTFSDATA=true
LATESTARTSERVICE=true
REPLACE=""

FASTCHG_PATH="/sys/class/qcom-battery/fastchg_mode"

ui_print ""
ui_print '     ___         __   __              __'
ui_print '    /   |  _____/ /__/ /______ ____  / /'
ui_print '   / /| | / ___/ //_/ //_/ __ `/ _ \/ / '
ui_print '  / ___ |/ /  / ,< / ,< / /_/ /  __/ /  '
ui_print ' /_/  |_/_/  /_/|_/_/|_|\__,_/\___/_/   '
ui_print '                                        '
ui_print ""
ui_print "   Welcome to Universal Fast Charger"
ui_print ""
ui_print " ----------------------------------"
ui_print ""

sleep 0.2
ui_print "- ⚙️ Module Version : $(grep_prop version "$TMPDIR/module.prop")"
sleep 0.2
ui_print "- 📱 Device Brand   : $(getprop ro.product.brand)"
sleep 0.2
ui_print "- 📱 Device Model   : $(getprop ro.product.model)"
sleep 0.2
ui_print "- 🤖 Android Ver    : $(getprop ro.build.version.release)"
sleep 0.2
ui_print "- 🏹 Device Arch    : $(getprop ro.product.cpu.abi)"
sleep 0.2
ui_print "- 🛠 Kernel Version : $(uname -r)"
sleep 0.2

ui_print ""
ui_print "================================"
ui_print " Universal Fast Charger"
ui_print " Developer : @arqzey"
ui_print "================================"
ui_print ""

if [ -f "$FASTCHG_PATH" ]; then
    ui_print "- Device Supported"
    chmod 666 "$FASTCHG_PATH"
    echo 1 > "$FASTCHG_PATH"
    ui_print "- Fast Charge Enabled"
else
    ui_print "- Device Not Supported"
fi

# =========================
# ON INSTALL
# =========================
on_install() {

    ui_print ""
    ui_print "- Extracting module files..."

    # Extract system files
    unzip -o "$ZIPFILE" 'system/*' -d "$MODPATH" >&2

    # Extract common files
    unzip -o "$ZIPFILE" 'common/*' -d "$TMPDIR" >&2

    # Extract WebUI
    ui_print "- Extracting WebUI..."
    if unzip -l "$ZIPFILE" | grep -q "webroot/"; then
        unzip -o "$ZIPFILE" 'webroot/*' -d "$MODPATH" >/dev/null 2>&1
    fi

    # Extract Banner
    ui_print "- Extracting banner..."
    if unzip -l "$ZIPFILE" | grep -q "banner.png"; then
        unzip -o "$ZIPFILE" 'banner.png' -d "$MODPATH" >/dev/null 2>&1
    fi

    # Copy scripts
    cp -af "$TMPDIR/common/sellscript" "$MODPATH/sellscript"
    cp -af "$TMPDIR/common/action.sh" "$MODPATH/action.sh"
    cp -af "$TMPDIR/common/service.sh" "$MODPATH/service.sh"

    # Set executable permission
    chmod 0755 "$MODPATH/sellscript"
    chmod 0755 "$MODPATH/action.sh"
    chmod 0755 "$MODPATH/service.sh"

    ui_print ""
    ui_print "- Installation Complete!"
    ui_print ""
}

# =========================
# SET PERMISSIONS
# =========================
set_permissions() {

    set_perm_recursive "$MODPATH" 0 0 0755 0644

    # Scripts
    set_perm "$MODPATH/sellscript" 0 0 0755
    set_perm "$MODPATH/action.sh" 0 0 0755
    set_perm "$MODPATH/service.sh" 0 0 0755

    # WebUI
    [ -d "$MODPATH/webroot" ] && \
    set_perm_recursive "$MODPATH/webroot" 0 0 0755 0644

    # Banner
    [ -f "$MODPATH/banner.png" ] && \
    set_perm "$MODPATH/banner.png" 0 0 0644
}

# =========================
# UNITY CUSTOM
# =========================
unity_custom() {
    :
}