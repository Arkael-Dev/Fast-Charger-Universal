// ============================================
// UNIVERSAL FAST CHARGING - WEB UI MONITORING
// Mobile Version - Touch Based Only
// Developer : @arqzey
// Version : 2.1 - WITH CHARGER SELECTION
// ============================================

// =========================
// CONFIGURATION (SESUAI SELLSCRIPT)
// =========================
const CONFIG = {
    updateInterval: 1000, // 1 detik (sesuai sleep 1 di sellscript)
    modulePath: "/data/adb/modules/FastCharger",
    batteryPath: "/sys/class/power_supply/battery",
    usbPath: "/sys/class/power_supply/usb",
    qcomPath: "/sys/class/qcom-battery",
    developer: "@arqzey",
    
    // WATTAGE TO CURRENT MAPPING (SESUAI SELLSCRIPT)
    // Format: "wattage": currentValue dalam microamps
    wattageMap: {
        "33W": 3300000,  // 3.3A
        "45W": 4500000,  // 4.5A
        "67W": 6700000,  // 6.7A
        "90W": 9000000,  // 9A (default sellscript)
        "120W": 12000000 // 12A
    },
    
    selectedWattage: "67W" // Default selection
};

// =========================
// GLOBAL STATE (SESUAI SELLSCRIPT VARIABLES)
// =========================
let PREV_STATUS = ""; // Variable global tracking status sebelumnya
let CHARGER_ENABLED = 1; // Flag charger enabled (sesuai sellscript)
let current_mode = ""; // Current mode tracking
let previous_mode = ""; // Previous mode tracking
let SELECTED_POWER = "67W"; // Selected power by user

// =========================
// SYSFS READER (SAFE READ/WRITE)
// =========================
const readSysfs = (path) => {
    try {
        const { errno, stdout, stderr } = ksu.exec(`cat ${path} 2>/dev/null`);
        if (errno || !stdout) return null;
        return stdout.trim();
    } catch (e) {
        return null;
    }
};

const writeSysfs = (value, path) => {
    try {
        const { errno, stderr } = ksu.exec(`echo ${value} > ${path} 2>/dev/null`);
        return errno === 0;
    } catch (e) {
        return false;
    }
};

// =========================
// WRITE FUNCTION (SESUAI SELLSCRIPT write())
// =========================
const safeWrite = (value, file) => {
    if (readSysfs(file) !== null) { // Check if file exists
        writeSysfs(value, file);
    }
};

// =========================
// GET CURRENT VALUE FROM WATTAGE (NEW FUNCTION)
// =========================
const getCurrentValue = (wattage) => {
    // Clean wattage string (remove "W" if present)
    const cleanWatt = wattage.replace("W", "");
    
    // Return mapped value or default 9000000 (9A)
    return CONFIG.wattageMap[`${cleanWatt}W`] || CONFIG.wattageMap[wattage] || 9000000;
};

// =========================
// GET CHARGER POWER (SESUAI SELLSCRIPT get_charger_power())
// =========================
const getChargerPower = () => {
    const STATUS = readSysfs(`${CONFIG.batteryPath}/status`);
    
    if (STATUS !== "Charging") {
        return null; // Not charging
    }
    
    // Cek charge_type node (sesuai sellscript)
    if (readSysfs(`${CONFIG.batteryPath}/charge_type`)) {
        return readSysfs(`${CONFIG.batteryPath}/charge_type`);
    } else {
        return "Fast"; // Default jika tidak ada node
    }
};

// =========================
// GET DEVICE MODEL (SESUAI SELLSCRIPT get_device_model())
// =========================
const getDeviceInfo = () => {
    const { stdout: model } = ksu.exec("getprop ro.product.model");
    const { stdout: android } = ksu.exec("getprop ro.build.version.release");
    const { stdout: kernel } = ksu.exec("uname -r");
    
    return {
        model: model ? model.trim() : "Unknown",
        android: android ? android.trim() : "Unknown",
        kernel: kernel ? kernel.trim() : "Unknown"
    };
};

// =========================
// GET CHARGER WATTAGE (SESUAI SELLSCRIPT get_charger_wattage())
// =========================
const getChargerWattage = (powerType) => {
    let WATTAGE = "33W"; // Default
    
    // Cek dari charge_current_max & voltage_max_design
    const CURRENT_MAX = readSysfs(`${CONFIG.batteryPath}/charge_current_max`);
    const VOLTAGE_MAX = readSysfs(`${CONFIG.batteryPath}/voltage_max_design`);
    
    if (CURRENT_MAX && VOLTAGE_MAX) {
        const currentVal = parseInt(CURRENT_MAX);
        const voltageVal = parseInt(VOLTAGE_MAX);
        const WATT = (currentVal * voltageVal) / 1000000000000;
        
        if (WATT > 0) {
            WATTAGE = `${Math.round(WATT)}W`;
        }
    }
    
    // Mapping sesuai sellscript case statement
    switch(powerType) {
        case "Ultra":
            WATTAGE = "120W";
            break;
        case "Turbo":
            WATTAGE = "90W";
            break;
        case "Fast":
            WATTAGE = "67W";
            break;
        case "Normal":
            WATTAGE = "45W";
            break;
        case "Slow":
            WATTAGE = "33W";
            break;
    }
    
    return WATTAGE;
};

// =========================
// BATTERY INFO GETTER (SESUAI SELLSCRIPT REALTIME INFO)
// =========================
const getBatteryInfo = () => {
    const bat = CONFIG.batteryPath;
    
    let capacity = readSysfs(`${bat}/capacity`);
    let status = readSysfs(`${bat}/status`);
    let current = readSysfs(`${bat}/current_now`);
    let voltage = readSysfs(`${bat}/voltage_now`);
    let temp = readSysfs(`${bat}/temp`);
    let chargeType = readSysfs(`${bat}/charge_type`);
    
    // Fix Values (SESUAI SELLSCRIPT)
    if (current) current = Math.abs(parseInt(current) / 1000);
    if (voltage) voltage = parseInt(voltage) / 1000;
    if (temp) temp = parseInt(temp) / 10;
    
    if (!chargeType) chargeType = "Fast";
    
    // Charge Mode Detection (SESUAI SELLSCRIPT)
    let chargeMode = "SUPER FAST";
    if (current && current < 1000) {
        chargeMode = "FAST BOOST";
    }
    
    // FIX NEGATIVE VALUE (SESUAI SELLSCRIPT)
    if (current && current < 0) {
        current = Math.abs(current);
    }
    
    return {
        capacity: capacity || "N/A",
        status: status || "Unknown",
        current: current || 0,
        voltage: voltage || 0,
        temp: temp || 0,
        chargeType: chargeType,
        chargeMode: chargeMode
    };
};

// =========================
// QCOM FAST CHARGE INFO (SESUAI SELLSCRIPT FAST CHARGE STATUS)
// =========================
const getQcomInfo = () => {
    const qcom = CONFIG.qcomPath;
    
    return {
        fastchgMode: readSysfs(`${qcom}/fastchg_mode`),
        quickChargeType: readSysfs(`${qcom}/quick_charge_type`),
        usbRealType: readSysfs(`${qcom}/usb_real_type`),
        powerMax: readSysfs(`${qcom}/power_max`),
        fgFastcharge: readSysfs(`${qcom}/fg1_fastcharge`),
        fcc: readSysfs(`${qcom}/fg1_fcc`),
        busCurrent: readSysfs(`${qcom}/bq2597x_bus_current`),
        busVoltage: readSysfs(`${qcom}/bq2597x_bus_voltage`),
        restrictChg: readSysfs(`${qcom}/restrict_chg`),
        restrictCur: readSysfs(`${qcom}/restrict_cur`)
    };
};

// =========================
// ENABLE FAST CHARGING (SESUAI SELLSCRIPT enable_fastcharge())
// DENGAN DUKUNGAN MULTI WATTAGE
// =========================
const enableFastCharge = (wattage) => {
    const qcom = CONFIG.qcomPath;
    const bat = CONFIG.batteryPath;
    const usb = CONFIG.usbPath;
    
    // GET CURRENT VALUE BERDASARKAN WATTAGE YANG DIPILIH
    const currentValue = getCurrentValue(wattage);
    
    // Update global selected power
    SELECTED_POWER = wattage;
    
    // FORCE QCOM (SESUAI SELLSCRIPT)
    safeWrite(1, `${qcom}/fg1_fastcharge`);
    safeWrite(1, `${qcom}/quick_charge_type`);
    safeWrite(1, `${qcom}/fastchg_mode`);
    
    // FCC (SESUAI SELLSCRIPT) - DYNAMIC VALUE
    safeWrite(currentValue, `${qcom}/fg1_fcc`);
    
    // USB LIMIT (SESUAI SELLSCRIPT) - DYNAMIC VALUE
    safeWrite(currentValue, `${usb}/current_max`);
    safeWrite(currentValue, `${usb}/input_current_limit`);
    
    // BATTERY LIMIT (SESUAI SELLSCRIPT) - DYNAMIC VALUE
    safeWrite(currentValue, `${bat}/constant_charge_current`);
    safeWrite(currentValue, `${bat}/charge_control_limit`);
    
    // EXTRA QCOM (SESUAI SELLSCRIPT)
    safeWrite(1, `${qcom}/restrict_chg`);
    safeWrite(0, `${qcom}/restrict_cur`);
    
    // REAPPLY AFTER DELAY (SESUAI SELLSCRIPT sleep 1)
    setTimeout(() => {
        safeWrite(currentValue, `${usb}/current_max`);
        safeWrite(currentValue, `${usb}/input_current_limit`);
        safeWrite(currentValue, `${bat}/constant_charge_current`);
    }, 1000);
    
    logConsole(`✅ [FAST CHARGE ENABLED - ${wattage}]`);
    logConsole(`📊 Current Value: ${currentValue} (${currentValue/1000000}A)`);
    showStatusMessage(`⚡ Fast Charging ACTIVE (${wattage})`, "#2ed573");
    
    // Trigger animation
    triggerChargingAnimation(true);
    
    // Update display
    updateElement("power-value", wattage);
};

// =========================
// SEND NOTIFICATION (SESUAI SELLSCRIPT send_notification())
// =========================
const sendNotification = (title, msg) => {
    try {
        su -lp 2000 -c `cmd notification post -S bigtext -t '${title}' 'FastCharge' '${msg}'`;
    } catch (e) {
        // Fallback: log ke console saja
        logConsole(`📢 NOTIF: ${title} - ${msg}`);
    }
};

// =========================
// UI UPDATE FUNCTIONS
// =========================
const updateElement = (id, value) => {
    const el = document.getElementById(id);
    if (el) el.textContent = value;
};

// Update Battery Display (SESUAI FORMAT SELLSCRIPT OUTPUT)
const updateBatteryDisplay = (info, deviceModel, chargerPower, chargerWattage) => {
    // Main Stats
    updateElement("battery-capacity", `${info.capacity}%`);
    updateElement("charging-status", info.status);
    updateElement("charge-type", info.chargeType || chargerPower || "Fast");
    updateElement("charge-mode", info.chargeMode);
    updateElement("current-value", `${info.current} mA`);
    updateElement("voltage-value", `${info.voltage} mV`);
    updateElement("temp-value", `${info.temp}°C`);
    updateElement("power-value", chargerWattage || SELECTED_POWER || "67W");
    updateElement("device-model", deviceModel);
    
    // Battery Progress Bar
    const progressBar = document.getElementById("battery-progress");
    if (progressBar && info.capacity !== "N/A") {
        progressBar.style.width = `${info.capacity}%`;
        
        // Color based on level (SESUAI SELLSCRIPT VISUAL)
        if (info.capacity >= 80) {
            progressBar.style.backgroundColor = "#2ed573";
        } else if (info.capacity >= 50) {
            progressBar.style.backgroundColor = "#ffa502";
        } else {
            progressBar.style.backgroundColor = "#ff4757";
        }
    }
    
    // Status Color (SESUAI SELLSCRIPT LOGIC)
    const statusEl = document.getElementById("charging-status");
    if (statusEl) {
        if (info.status === "Charging") {
            statusEl.style.color = "#2ed573";
            statusEl.className = "battery-status charging";
        } else if (info.status === "Full" || info.capacity == 100) {
            statusEl.style.color = "#1e90ff";
            statusEl.className = "battery-status full";
        } else {
            statusEl.style.color = "#ff4757";
            statusEl.className = "battery-status not-charging";
        }
    }
    
    // Temperature Warning (>45°C = merah) (SESUAI SELLSCRIPT)
    const tempEl = document.getElementById("temp-value");
    if (tempEl) {
        if (info.temp > 45) {
            tempEl.style.color = "#ff4757";
            tempEl.className = "stat-value temp-warning";
        } else {
            tempEl.style.color = "#ff6b81";
            tempEl.className = "stat-value temp";
        }
    }
};

// Update QCOM Display (SESUAI SELLSCRIPT OUTPUT FORMAT)
const updateQcomDisplay = (qcomInfo) => {
    updateElement("fastchg-mode", qcomInfo.fastchgMode || "N/A");
    updateElement("quick-charge-type", qcomInfo.quickChargeType || "N/A");
    updateElement("usb-real-type", qcomInfo.usbRealType || "N/A");
    updateElement("power-max", qcomInfo.powerMax ? `${qcomInfo.powerMax}W` : "N/A");
    updateElement("fg-fastcharge", qcomInfo.fgFastcharge || "N/A");
    updateElement("fcc-value", qcomInfo.fcc || "N/A");
    updateElement("bus-current", qcomInfo.busCurrent || "N/A");
    updateElement("bus-voltage", qcomInfo.busVoltage || "N/A");
};

// Update Device Info (SESUAI ACTION.SH)
const updateDeviceDisplay = (deviceInfo) => {
    updateElement("device-model", deviceInfo.model);
    updateElement("android-version", deviceInfo.android);
    updateElement("kernel-version", deviceInfo.kernel);
    updateElement("developer-credit", `@arqzey`);
};

// =========================
// CONSOLE LOG (TERMINAL STYLE - SESUAI SELLSCRIPT ECHO)
// =========================
const logConsole = (message) => {
    const consoleLog = document.getElementById("console-log");
    if (consoleLog) {
        const timestamp = new Date().toLocaleTimeString('id-ID', { 
            hour: '2-digit', 
            minute: '2-digit', 
            second: '2-digit' 
        });
        consoleLog.innerHTML += `<div class="log-entry">[${timestamp}] ${message}</div>`;
        consoleLog.scrollTop = consoleLog.scrollHeight;
    }
    
    // Juga log ke browser console untuk debug
    console.log(`[FastCharger] ${message}`);
};

const showStatusMessage = (message, color) => {
    const el = document.getElementById("status-message");
    if (el) {
        el.textContent = message;
        el.style.color = color;
        // Auto hide after 3 seconds
        setTimeout(() => {
            el.textContent = "";
        }, 3000);
    }
};

// =========================
// CHARGING ANIMATION TRIGGER
// =========================
const triggerChargingAnimation = (isActive) => {
    const batteryCard = document.querySelector('.battery-card');
    if (batteryCard) {
        if (isActive) {
            batteryCard.classList.add('charging-active');
        } else {
            batteryCard.classList.remove('charging-active');
        }
    }
};

// =========================
// DISABLE FAST CHARGE (MANUAL STOP)
// =========================
const disableFastCharge = () => {
    safeWrite(0, `${CONFIG.batteryPath}/constant_charge_current`);
    CHARGER_ENABLED = 0;
    logConsole("⏹️ Fast Charging DISABLED (Manual)");
    showStatusMessage("⏹️ Charging Stopped", "#ff4757");
    triggerChargingAnimation(false);
};

// =========================
// MAIN MONITORING LOOP (SESUAI SELLSCRIPT while true LOOP)
// =========================
let isMonitoring = true;

const startMonitoring = () => {
    logConsole("==================================");
    logConsole(" UNIVERSAL FAST CHARGING ACTIVE");
    logConsole("==================================");
    logConsole("");
    logConsole(`🚀 Monitor Dimulai - Dev: ${CONFIG.developer}`);
    logConsole(`⚡ Tersedia: 33W | 45W | 67W | 90W | 120W`);
    logConsole("");
    
    // Get Device Info sekali (SESUAI SELLSCRIPT startup)
    const deviceInfo = getDeviceInfo();
    updateDeviceDisplay(deviceInfo);
    logConsole(`📱 Device: ${deviceInfo.model}`);
    logConsole(`🤖 Android: ${deviceInfo.android}`);
    logConsole(`🐧 Kernel: ${deviceInfo.kernel}`);
    logConsole("");
    
    // Main Loop - update setiap 1 detik (SESUAI SELLSCRIPT sleep 1)
    setInterval(() => {
        if (!isMonitoring) return;
        
        // Get Charger Status (SESUAI SELLSCRIPT CHARGER_STATUS)
        const CHARGER_STATUS = readSysfs(`${CONFIG.batteryPath}/status`);
        const BATTERY_CAPACITY = readSysfs(`${CONFIG.batteryPath}/capacity`);
        
        // Get Charger Power Type (SESUAI SELLSCRIPT CHARGER_POWER)
        const CHARGER_POWER = getChargerPower();
        
        // Calculate Wattage (SESUAI SELLSCRIPT CHARGER_WATTAGE)
        const CHARGER_WATTAGE = getChargerWattage(CHARGER_POWER);
        
        // Get Battery Info (SESUAI SELLSCRIPT REALTIME INFO)
        const batteryInfo = getBatteryInfo();
        updateBatteryDisplay(batteryInfo, deviceInfo.model, CHARGER_POWER, CHARGER_WATTAGE);
        
        // Get QCOM Info (SESUAI SELLSCRIPT FAST CHARGE STATUS)
        const qcomInfo = getQcomInfo();
        updateQcomDisplay(qcomInfo);
        
        // FORCE FAST CHARGE EVERY LOOP (SESUAI SELLSCRIPT)
        // GUNAKAN SELECTED POWER JIKA USER SUDAH MEMILIH
        if (CHARGER_STATUS === "Charging") {
            const activeWattage = SELECTED_POWER || CHARGER_WATTAGE || "67W";
            enableFastCharge(activeWattage);
            
            // ENABLE FAST CHARGE ON FIRST DETECT (SESUAI SELLSCRIPT)
            if (PREV_STATUS !== "Charging") {
                logConsole("");
                logConsole("[FAST CHARGE ENABLED]");
                logConsole(`Device  : ${deviceInfo.model}`);
                logConsole(`Type    : ${CHARGER_POWER || "Fast"}`);
                logConsole(`Power   : ${activeWattage}`);
                logConsole(`Mode    : User Selected`);
                logConsole("");
                
                // Send Notification (SESUAI SELLSCRIPT send_notification)
                sendNotification(
                    "⚡ Fast Charging Active",
                    `📱 ${deviceInfo.model} | 🔌 ${CHARGER_POWER || "Fast"} | 🚀 ${activeWattage}`
                );
                
                CHARGER_ENABLED = 1;
            }
            
            // BATTERY FULL PROTECTION (SESUAI SELLSCRIPT)
            if (parseInt(BATTERY_CAPACITY) >= 100 && CHARGER_ENABLED === 1) {
                logConsole("");
                logConsole("[BATTERY FULL]");
                logConsole("Stopping charging...");
                logConsole("");
                
                safeWrite(0, `${CONFIG.batteryPath}/constant_charge_current`);
                
                // Send Notification (SESUAI SELLSCRIPT)
                sendNotification(
                    "🔋 Battery Full",
                    "Charging stopped to protect battery"
                );
                
                showStatusMessage("🔋 Battery FULL", "#ffa502");
                CHARGER_ENABLED = 0;
                triggerChargingAnimation(false);
            }
        }
        
        // DISCONNECTED DETECTION (SESUAI SELLSCRIPT)
        if (CHARGER_STATUS === "Not Charging" && PREV_STATUS === "Charging") {
            logConsole("");
            logConsole("[CHARGER DISCONNECTED]");
            logConsole("");
            
            // Send Notification (SESUAI SELLSCRIPT)
            sendNotification(
                "Charger Disconnected",
                "Charging stopped"
            );
            
            showStatusMessage("🔌 Charger Removed", "#ffa502");
            triggerChargingAnimation(false);
        }
        
        // REALTIME INFO DISPLAY (SESUAI SELLSCRIPT echo output)
        // Sudah di-handle oleh updateBatteryDisplay & updateQcomDisplay
        
        // Update Previous Status (SESUAI SELLSCRIPT PREV_STATUS)
        PREV_STATUS = CHARGER_STATUS;
        
    }, CONFIG.updateInterval); // 1000ms = 1 detik (SESUAI SELLSCRIPT sleep 1)
};

// =========================
// TOUCH BUTTON HANDLERS (MOBILE ONLY)
// =========================

// Toggle Fast Charge Button (TAP)
document.getElementById("btn-toggle-fastcharge")?.addEventListener("click", function() {
    this.classList.add("touched"); // visual feedback
    setTimeout(() => this.classList.remove("touched"), 200);
    
    const currentState = this.getAttribute("data-enabled");
    
    if (currentState === "true") {
        disableFastCharge();
        this.innerHTML = "⚡ AKTIFKAN FAST CHARGE";
        this.setAttribute("data-enabled", "false");
        this.style.background = "linear-gradient(135deg, #2ed573, #17c964)";
        this.classList.remove("btn-toggle-disable");
        this.classList.add("btn-toggle-enable");
    } else {
        // Gunakan selected power atau default 67W
        const wattage = SELECTED_POWER || "67W";
        enableFastCharge(wattage);
        this.innerHTML = "⏹️ NONAKTIFKAN FAST CHARGE";
        this.setAttribute("data-enabled", "true");
        this.style.background = "linear-gradient(135deg, #ff4757, #ee3344)";
        this.classList.remove("btn-toggle-enable");
        this.classList.add("btn-toggle-disable");
    }
});

// Stop Charging Button (TAP) - SESUAI SELLSCRIPT manual stop
document.getElementById("btn-stop-charging")?.addEventListener("click", function() {
    this.classList.add("touched");
    setTimeout(() => this.classList.remove("touched"), 200);
    
    safeWrite(0, `${CONFIG.batteryPath}/constant_charge_current`);
    CHARGER_ENABLED = 0;
    logConsole("🛑 Charging Dihentikan Manual");
    showStatusMessage("🛑 Charging STOPPED", "#ff4757");
    triggerChargingAnimation(false);
});

// Refresh Info Button (TAP)
document.getElementById("btn-refresh")?.addEventListener("click", function() {
    this.classList.add("touched");
    setTimeout(() => this.classList.remove("touched"), 200);
    
    const deviceInfo = getDeviceInfo();
    updateDeviceDisplay(deviceInfo);
    logConsole("🔄 Info Diperbarui");
    showStatusMessage("🔄 Refresh OK", "#1e90ff");
});

// Clear Log Button (TAP)
document.getElementById("btn-clear-log")?.addEventListener("click", function() {
    this.classList.add("touched");
    setTimeout(() => this.classList.remove("touched"), 200);
    
    const consoleLog = document.getElementById("console-log");
    if (consoleLog) consoleLog.innerHTML = "";
    showStatusMessage("🗑️ Log Dihapus", "#888");
});

// Copy Info Button (TAP) - Copy all stats to clipboard (SESUAI SELLSCRIPT format)
document.getElementById("btn-copy-info")?.addEventListener("click", function() {
    this.classList.add("touched");
    setTimeout(() => this.classList.remove("touched"), 200);
    
    const batteryInfo = getBatteryInfo();
    const qcomInfo = getQcomInfo();
    const deviceInfo = getDeviceInfo();
    const chargerPower = getChargerPower();
    const chargerWattage = getChargerWattage(chargerPower);
    
    const text = `
==================================
 UNIVERSAL FAST CHARGING
 Developer: @arqzey
 Available: 33W | 45W | 67W | 90W | 120W
==================================

Device      : ${deviceInfo.model}
Battery     : ${batteryInfo.capacity}%
Status      : ${batteryInfo.status}
Charge Type : ${chargerPower || "Fast"}
Charge Mode : ${batteryInfo.chargeMode}
Selected    : ${SELECTED_POWER || "Auto"}
Detected    : ${chargerWattage}
Current     : ${batteryInfo.current} mA
Voltage     : ${batteryInfo.voltage} mV
Temperature : ${batteryInfo.temp}°C

=== FAST CHARGE STATUS ===
Fastchg Mode  : ${qcomInfo.fastchgMode || "N/A"}
Quick Charge  : ${qcomInfo.quickChargeType || "N/A"}
USB Real Type : ${qcomInfo.usbRealType || "N/A"}
Power Max     : ${qcomInfo.powerMax ? qcomInfo.powerMax + "W" : "N/A"}
FG Fastcharge : ${qcomInfo.fgFastcharge || "N/A"}
FCC           : ${qcomInfo.fcc || "N/A"}
Bus Current   : ${qcomInfo.busCurrent || "N/A"}
Bus Voltage   : ${qcomInfo.busVoltage || "N/A"}

==================================
`.trim();
    
    // Copy to clipboard (mobile)
    if (navigator.clipboard) {
        navigator.clipboard.writeText(text).then(() => {
            logConsole("📋 Info Disalin!");
            showStatusMessage("📋 Copied!", "#2ed573");
        });
    } else {
        // Fallback for older browsers
        const textarea = document.createElement('textarea');
        textarea.value = text;
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
        logConsole("📋 Info Disalin!");
        showStatusMessage("📋 Copied!", "#2ed573");
    }
});

// =========================
// WATTAGE SELECTION BUTTONS (33W, 45W, 67W, 90W, 120W)
// =========================

// Helper function untuk set active wattage button
const setActiveWattageButton = (wattage) => {
    // Remove active class dari semua tombol wattage
    document.querySelectorAll('.watt-button').forEach(btn => {
        btn.classList.remove('active');
    });
    
    // Remove active dari auto button
    document.querySelector('.auto-button')?.classList.remove('active');
    
    // Add active ke button yang dipilih
    const targetBtn = document.querySelector(`.watt-button[data-watt="${wattage}"]`);
    if (targetBtn) {
        targetBtn.classList.add('active');
    }
    
    // Update global state
    SELECTED_POWER = wattage;
    
    // Log dan tampilkan pesan
    logConsole(`⚡ Power Dipilih: ${wattage}`);
    showStatusMessage(`⚡ Terpilih: ${wattage}`, "#ffa502");
    
    // Update display
    updateElement("power-value", wattage);
};

// Wattage Buttons Event Listeners
document.querySelectorAll('.watt-button').forEach(btn => {
    btn.addEventListener('click', function() {
        // Visual feedback
        this.classList.add("touched");
        setTimeout(() => this.classList.remove("touched"), 200);
        
        // Ambil nilai wattage dari attribute
        const watt = this.getAttribute('data-watt');
        
        // Set sebagai active
        setActiveWattageButton(watt);
        
        // Jika charger sedang aktif, re-apply dengan wattage baru
        const toggleBtn = document.getElementById("btn-toggle-fastcharge");
        if (toggleBtn && toggleBtn.getAttribute("data-enabled") === "true") {
            enableFastCharge(watt);
            logConsole(`🔄 Re-applied Fast Charge dengan ${watt}`);
        }
    });
});

// Auto Button - Auto detect wattage (sesuai sellscript original)
document.querySelector('.auto-button')?.addEventListener('click', function() {
    // Visual feedback
    this.classList.add("touched");
    setTimeout(() => this.classList.remove("touched"), 200);
    
    // Remove active dari semua watt buttons
    document.querySelectorAll('.watt-button').forEach(b => b.classList.remove('active'));
    
    // Add active ke auto button
    this.classList.add('active');
    
    // Reset ke auto mode
    SELECTED_POWER = null; // Null berarti auto-detect
    
    // Detect otomatis dari sistem
    const chargerPower = getChargerPower();
    const autoWattage = getChargerWattage(chargerPower);
    
    logConsole(`🤖 Mode AUTO - Terdeteksi: ${autoWattage}`);
    showStatusMessage(`🤖 AUTO: ${autoWattage}`, "#2ed573");
    
    // Update display
    updateElement("power-value", `${autoWattage} (Auto)`);
    
    // Jika charger aktif, apply dengan auto-detected wattage
    const toggleBtn = document.getElementById("btn-toggle-fastcharge");
    if (toggleBtn && toggleBtn.getAttribute("data-enabled") === "true") {
        enableFastCharge(autoWattage);
    }
});

// Quick Select Buttons (opsional - shortcut untuk wattage umum)
const setupQuickSelect = () => {
    // 33W - Slow/Safe charging
    document.getElementById("btn-33w")?.addEventListener("click", function() {
        setActiveWattageButton("33W");
        if (document.getElementById("btn-toggle-fastcharge")?.getAttribute("data-enabled") === "true") {
            enableFastCharge("33W");
        }
    });
    
    // 45W - Normal charging
    document.getElementById("btn-45w")?.addEventListener("click", function() {
        setActiveWattageButton("45W");
        if (document.getElementById("btn-toggle-fastcharge")?.getAttribute("data-enabled") === "true") {
            enableFastCharge("45W");
        }
    });
    
    // 67W - Fast charging (default)
    document.getElementById("btn-67w")?.addEventListener("click", function() {
        setActiveWattageButton("67W");
        if (document.getElementById("btn-toggle-fastcharge")?.getAttribute("data-enabled") === "true") {
            enableFastCharge("67W");
        }
    });
    
    // 90W - Turbo charging
    document.getElementById("btn-90w")?.addEventListener("click", function() {
        setActiveWattageButton("90W");
        if (document.getElementById("btn-toggle-fastcharge")?.getAttribute("data-enabled") === "true") {
            enableFastCharge("90W");
        }
    });
    
    // 120W - Ultra charging
    document.getElementById("btn-120w")?.addEventListener("click", function() {
        setActiveWattageButton("120W");
        if (document.getElementById("btn-toggle-fastcharge")?.getAttribute("data-enabled") === "true") {
            enableFastCharge("120W");
        }
    });
};

// =========================
// INITIALIZATION (SESUAI SERVICE.SH BOOT COMPLETE)
// =========================
document.addEventListener("DOMContentLoaded", () => {
    logConsole("==================================");
    logConsole(" ⚡ UNIVERSAL FAST CHARGING ⚡");
    logConsole(" Version 2.1 - Multi Wattage Support");
    logConsole("==================================");
    logConsole("");
    logConsole("💡 Pilihan Charger:");
    logConsole("   • 33W - Safe/Slow");
    logConsole("   • 45W - Normal");
    logConsole("   • 67W - Fast (Default)");
    logConsole("   • 90W - Turbo");
    logConsole("   • 120W - Ultra");
    logConsole("   • AUTO - Detect Otomatis");
    logConsole("");
    
    // Setup quick select buttons
    setupQuickSelect();
    
    // Start Monitoring (SESUAI SELLSCRIPT main loop)
    startMonitoring();
    
    // Initial Check (SESUAI SELLSCRIPT startup delay)
    setTimeout(() => {
        const batteryInfo = getBatteryInfo();
        if (batteryInfo.status === "Charging") {
            logConsole("🔌 Charger Terdeteksi - Starting...");
            // Default ke 67W atau selected power
            const initialWattage = SELECTED_POWER || "67W";
            enableFastCharge(initialWattage);
            
            // Set initial button active state
            if (SELECTED_POWER) {
                setActiveWattageButton(SELECTED_POWER);
            }
        } else {
            logConsole("🔌 Tidak Ada Charger - Menunggu...");
            showStatusMessage("🔌 Plug in Charger", "#888");
        }
    }, 2000); // 2 detik delay (sesuai sleep 10 di service.sh + boot time)
});

// =========================
// VISUAL FEEDBACK CSS (Inject otomatis)
// =========================
const style = document.createElement('style');
style.textContent = `
    .touched {
        transform: scale(0.95);
        opacity: 0.8;
    }
    
    button {
        transition: all 0.2s ease;
        touch-action: manipulation;
        -webkit-tap-highlight-color: transparent;
    }
    
    button:active {
        transform: scale(0.95);
    }
    
    .log-entry {
        border-left: 3px solid #00d2ff;
        padding-left: 10px;
        margin-bottom: 6px;
        font-size: 12px;
        line-height: 1.6;
    }
    
    /* Wattage Button Active State */
    .watt-button.active,
    .auto-button.active {
        background: linear-gradient(135deg, #ffa502, #ff6348) !important;
        color: white !important;
        border: 2px solid #fff !important;
        box-shadow: 0 0 15px rgba(255, 165, 2, 0.5) !important;
        transform: scale(1.05);
    }
    
    /* Wattage Button Hover/Touch Effect */
    .watt-button:active,
    .auto-button:active {
        transform: scale(0.95);
    }
`;
document.head.appendChild(style);

// Debug Output
console.log("%c⚡ Universal Fast Charging v2.1 - Mobile UI Ready", "color: #2ed573; font-size: 14px; font-weight: bold;");
console.log("%cDeveloper: @arqzey", "color: #ffa502;");
console.log("%c✅ Multi-Wattage Support: 33W | 45W | 67W | 90W | 120W", "color: #1e90ff;");
console.log("%c🔄 Sync with sellscript complete!", "color: #2ed573;");