import { CPU } from '../cpu/cpu.js';

export const INT0 = {
    EICR: 0x69,
    EIMSK: 0x3d,
    EIFR: 0x3c,
    index: 0,
    iscOffset: 0,
    interrupt: 2
};
export const INT1 = {
    EICR: 0x69,
    EIMSK: 0x3d,
    EIFR: 0x3c,
    index: 1,
    iscOffset: 2,
    interrupt: 4
};
export const PCINT0 = {
    PCIE: 0,
    PCICR: 0x68,
    PCIFR: 0x3b,
    PCMSK: 0x6b,
    pinChangeInterrupt: 6,
    mask: 0xff,
    offset: 0
};
export const PCINT1 = {
    PCIE: 1,
    PCICR: 0x68,
    PCIFR: 0x3b,
    PCMSK: 0x6c,
    pinChangeInterrupt: 8,
    mask: 0xff,
    offset: 0
};
export const PCINT2 = {
    PCIE: 2,
    PCICR: 0x68,
    PCIFR: 0x3b,
    PCMSK: 0x6d,
    pinChangeInterrupt: 10,
    mask: 0xff,
    offset: 0
};
export const portAConfig = {
    PIN: 0x20,
    DDR: 0x21,
    PORT: 0x22,
    externalInterrupts: []
};
export const portBConfig = {
    PIN: 0x23,
    DDR: 0x24,
    PORT: 0x25,
    pinChange: PCINT0,
    externalInterrupts: []
};
export const portCConfig = {
    PIN: 0x26,
    DDR: 0x27,
    PORT: 0x28,
    pinChange: PCINT1,
    externalInterrupts: []
};
export const portDConfig = {
    PIN: 0x29,
    DDR: 0x2a,
    PORT: 0x2b,
    pinChange: PCINT2,
    externalInterrupts: [
        null,
        null,
        INT0,
        INT1
    ]
};
export const portEConfig = {
    PIN: 0x2c,
    DDR: 0x2d,
    PORT: 0x2e,
    externalInterrupts: []
};
export const portFConfig = {
    PIN: 0x2f,
    DDR: 0x30,
    PORT: 0x31,
    externalInterrupts: []
};
export const portGConfig = {
    PIN: 0x32,
    DDR: 0x33,
    PORT: 0x34,
    externalInterrupts: []
};
export const portHConfig = {
    PIN: 0x100,
    DDR: 0x101,
    PORT: 0x102,
    externalInterrupts: []
};
export const portJConfig = {
    PIN: 0x103,
    DDR: 0x104,
    PORT: 0x105,
    externalInterrupts: []
};
export const portKConfig = {
    PIN: 0x106,
    DDR: 0x107,
    PORT: 0x108,
    externalInterrupts: []
};
export const portLConfig = {
    PIN: 0x109,
    DDR: 0x10a,
    PORT: 0x10b,
    externalInterrupts: []
};
export var PinState = /*#__PURE__*/ function(PinState) {
    PinState[PinState["Low"] = 0] = "Low";
    PinState[PinState["High"] = 1] = "High";
    PinState[PinState["Input"] = 2] = "Input";
    PinState[PinState["InputPullUp"] = 3] = "InputPullUp";
    return PinState;
}({});
export var PinOverrideMode = /*#__PURE__*/ function(PinOverrideMode) {
    PinOverrideMode[PinOverrideMode["None"] = 0] = "None";
    PinOverrideMode[PinOverrideMode["Enable"] = 1] = "Enable";
    PinOverrideMode[PinOverrideMode["Set"] = 2] = "Set";
    PinOverrideMode[PinOverrideMode["Clear"] = 3] = "Clear";
    PinOverrideMode[PinOverrideMode["Toggle"] = 4] = "Toggle";
    return PinOverrideMode;
}({});
var InterruptMode = /*#__PURE__*/ function(InterruptMode) {
    InterruptMode[InterruptMode["LowLevel"] = 0] = "LowLevel";
    InterruptMode[InterruptMode["Change"] = 1] = "Change";
    InterruptMode[InterruptMode["FallingEdge"] = 2] = "FallingEdge";
    InterruptMode[InterruptMode["RisingEdge"] = 3] = "RisingEdge";
    return InterruptMode;
}(InterruptMode || {});
export class AVRIOPort {
    cpu;
    portConfig;
    externalClockListeners = [];
    externalInts;
    PCINT;
    listeners = [];
    pinValue = 0;
    overrideMask = 0xff;
    overrideValue = 0;
    lastValue = 0;
    lastDdr = 0;
    lastPin = 0;
    openCollector = 0;
    constructor(cpu, portConfig){
        this.cpu = cpu;
        this.portConfig = portConfig;
        cpu.gpioPorts.add(this);
        cpu.gpioByPort[portConfig.PORT] = this;
        cpu.writeHooks[portConfig.DDR] = (value)=>{
            const portValue = cpu.data[portConfig.PORT];
            cpu.data[portConfig.DDR] = value;
            this.writeGpio(portValue, value);
            this.updatePinRegister(value);
            return true;
        };
        cpu.writeHooks[portConfig.PORT] = (value)=>{
            const ddrMask = cpu.data[portConfig.DDR];
            cpu.data[portConfig.PORT] = value;
            this.writeGpio(value, ddrMask);
            this.updatePinRegister(ddrMask);
            return true;
        };
        cpu.writeHooks[portConfig.PIN] = (value, oldValue, addr, mask)=>{
            const oldPortValue = cpu.data[portConfig.PORT];
            const ddrMask = cpu.data[portConfig.DDR];
            const portValue = oldPortValue ^ value & mask;
            cpu.data[portConfig.PORT] = portValue;
            this.writeGpio(portValue, ddrMask);
            this.updatePinRegister(ddrMask);
            return true;
        };
        const { externalInterrupts } = portConfig;
        this.externalInts = externalInterrupts.map((externalConfig)=>externalConfig ? {
                address: externalConfig.interrupt,
                flagRegister: externalConfig.EIFR,
                flagMask: 1 << externalConfig.index,
                enableRegister: externalConfig.EIMSK,
                enableMask: 1 << externalConfig.index
            } : null);
        const EICR = new Set(externalInterrupts.map((item)=>item?.EICR));
        for (const EICRx of EICR){
            this.attachInterruptHook(EICRx || 0);
        }
        const EIMSK = externalInterrupts.find((item)=>item && item.EIMSK)?.EIMSK ?? 0;
        this.attachInterruptHook(EIMSK, 'mask');
        const EIFR = externalInterrupts.find((item)=>item && item.EIFR)?.EIFR ?? 0;
        this.attachInterruptHook(EIFR, 'flag');
        const { pinChange } = portConfig;
        this.PCINT = pinChange ? {
            address: pinChange.pinChangeInterrupt,
            flagRegister: pinChange.PCIFR,
            flagMask: 1 << pinChange.PCIE,
            enableRegister: pinChange.PCICR,
            enableMask: 1 << pinChange.PCIE
        } : null;
        if (pinChange) {
            const { PCIFR, PCMSK } = pinChange;
            cpu.writeHooks[PCIFR] = (value)=>{
                for (const gpio of this.cpu.gpioPorts){
                    const { PCINT } = gpio;
                    if (PCINT) {
                        cpu.clearInterruptByFlag(PCINT, value);
                    }
                }
                return true;
            };
            cpu.writeHooks[PCMSK] = (value)=>{
                cpu.data[PCMSK] = value;
                for (const gpio of this.cpu.gpioPorts){
                    const { PCINT } = gpio;
                    if (PCINT) {
                        cpu.updateInterruptEnable(PCINT, value);
                    }
                }
                return true;
            };
        }
    }
    addListener(listener) {
        this.listeners.push(listener);
    }
    removeListener(listener) {
        this.listeners = this.listeners.filter((l)=>l !== listener);
    }
    pinState(index) {
        const ddr = this.cpu.data[this.portConfig.DDR];
        const port = this.cpu.data[this.portConfig.PORT];
        const bitMask = 1 << index;
        const openState = port & bitMask ? 3 : 2;
        const highValue = this.openCollector & bitMask ? openState : 1;
        if (ddr & bitMask) {
            return this.lastValue & bitMask ? highValue : 0;
        } else {
            return openState;
        }
    }
    setPin(index, value) {
        const bitMask = 1 << index;
        this.pinValue &= ~bitMask;
        if (value) {
            this.pinValue |= bitMask;
        }
        this.updatePinRegister(this.cpu.data[this.portConfig.DDR]);
    }
    timerOverridePin(pin, mode) {
        const { cpu, portConfig } = this;
        const pinMask = 1 << pin;
        if (mode === 0) {
            this.overrideMask |= pinMask;
            this.overrideValue &= ~pinMask;
        } else {
            this.overrideMask &= ~pinMask;
            switch(mode){
                case 1:
                    this.overrideValue &= ~pinMask;
                    this.overrideValue |= cpu.data[portConfig.PORT] & pinMask;
                    break;
                case 2:
                    this.overrideValue |= pinMask;
                    break;
                case 3:
                    this.overrideValue &= ~pinMask;
                    break;
                case 4:
                    this.overrideValue ^= pinMask;
                    break;
            }
        }
        const ddrMask = cpu.data[portConfig.DDR];
        this.writeGpio(cpu.data[portConfig.PORT], ddrMask);
        this.updatePinRegister(ddrMask);
    }
    updatePinRegister(ddr) {
        const newPin = this.pinValue & ~ddr | this.lastValue & ddr;
        this.cpu.data[this.portConfig.PIN] = newPin;
        if (this.lastPin !== newPin) {
            for(let index = 0; index < 8; index++){
                if ((newPin & 1 << index) !== (this.lastPin & 1 << index)) {
                    const value = !!(newPin & 1 << index);
                    this.toggleInterrupt(index, value);
                    this.externalClockListeners[index]?.(value);
                }
            }
            this.lastPin = newPin;
        }
    }
    toggleInterrupt(pin, risingEdge) {
        const { cpu, portConfig, externalInts, PCINT } = this;
        const { externalInterrupts, pinChange } = portConfig;
        const externalConfig = externalInterrupts[pin];
        const external = externalInts[pin];
        if (external && externalConfig) {
            const { EIMSK, index, EICR, iscOffset } = externalConfig;
            if (cpu.data[EIMSK] & 1 << index) {
                const configuration = cpu.data[EICR] >> iscOffset & 0x3;
                let generateInterrupt = false;
                external.constant = false;
                switch(configuration){
                    case 0:
                        generateInterrupt = !risingEdge;
                        external.constant = true;
                        break;
                    case 1:
                        generateInterrupt = true;
                        break;
                    case 2:
                        generateInterrupt = !risingEdge;
                        break;
                    case 3:
                        generateInterrupt = risingEdge;
                        break;
                }
                if (generateInterrupt) {
                    cpu.setInterruptFlag(external);
                } else if (external.constant) {
                    cpu.clearInterrupt(external, true);
                }
            }
        }
        if (pinChange && PCINT && pinChange.mask & 1 << pin) {
            const { PCMSK } = pinChange;
            if (cpu.data[PCMSK] & 1 << pin + pinChange.offset) {
                cpu.setInterruptFlag(PCINT);
            }
        }
    }
    attachInterruptHook(register, registerType = 'other') {
        if (!register) {
            return;
        }
        const { cpu } = this;
        cpu.writeHooks[register] = (value)=>{
            if (registerType !== 'flag') {
                cpu.data[register] = value;
            }
            for (const gpio of cpu.gpioPorts){
                for (const external of gpio.externalInts){
                    if (external && registerType === 'mask') {
                        cpu.updateInterruptEnable(external, value);
                    }
                    if (external && !external.constant && registerType === 'flag') {
                        cpu.clearInterruptByFlag(external, value);
                    }
                }
                gpio.checkExternalInterrupts();
            }
            return true;
        };
    }
    checkExternalInterrupts() {
        const { cpu } = this;
        const { externalInterrupts } = this.portConfig;
        for(let pin = 0; pin < 8; pin++){
            const external = externalInterrupts[pin];
            if (!external) {
                continue;
            }
            const pinValue = !!(this.lastPin & 1 << pin);
            const { EIFR, EIMSK, index, EICR, iscOffset, interrupt } = external;
            if (!(cpu.data[EIMSK] & 1 << index) || pinValue) {
                continue;
            }
            const configuration = cpu.data[EICR] >> iscOffset & 0x3;
            if (configuration === 0) {
                cpu.queueInterrupt({
                    address: interrupt,
                    flagRegister: EIFR,
                    flagMask: 1 << index,
                    enableRegister: EIMSK,
                    enableMask: 1 << index,
                    constant: true
                });
            }
        }
    }
    writeGpio(value, ddr) {
        const newValue = (value & this.overrideMask | this.overrideValue) & ddr | value & ~ddr;
        const prevValue = this.lastValue;
        if (newValue !== prevValue || ddr !== this.lastDdr) {
            this.lastValue = newValue;
            this.lastDdr = ddr;
            for (const listener of this.listeners){
                listener(newValue, prevValue);
            }
        }
    }
}
