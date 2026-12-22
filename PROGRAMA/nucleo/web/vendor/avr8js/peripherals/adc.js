import { CPU } from '../cpu/cpu.js';

export var ADCReference = /*#__PURE__*/ function(ADCReference) {
    ADCReference[ADCReference["AVCC"] = 0] = "AVCC";
    ADCReference[ADCReference["AREF"] = 1] = "AREF";
    ADCReference[ADCReference["Internal1V1"] = 2] = "Internal1V1";
    ADCReference[ADCReference["Internal2V56"] = 3] = "Internal2V56";
    ADCReference[ADCReference["Reserved"] = 4] = "Reserved";
    return ADCReference;
}({});
export var ADCMuxInputType = /*#__PURE__*/ function(ADCMuxInputType) {
    ADCMuxInputType[ADCMuxInputType["SingleEnded"] = 0] = "SingleEnded";
    ADCMuxInputType[ADCMuxInputType["Differential"] = 1] = "Differential";
    ADCMuxInputType[ADCMuxInputType["Constant"] = 2] = "Constant";
    ADCMuxInputType[ADCMuxInputType["Temperature"] = 3] = "Temperature";
    return ADCMuxInputType;
}({});
export const atmega328Channels = {
    0: {
        type: 0,
        channel: 0
    },
    1: {
        type: 0,
        channel: 1
    },
    2: {
        type: 0,
        channel: 2
    },
    3: {
        type: 0,
        channel: 3
    },
    4: {
        type: 0,
        channel: 4
    },
    5: {
        type: 0,
        channel: 5
    },
    6: {
        type: 0,
        channel: 6
    },
    7: {
        type: 0,
        channel: 7
    },
    8: {
        type: 3
    },
    14: {
        type: 2,
        voltage: 1.1
    },
    15: {
        type: 2,
        voltage: 0
    }
};
const fallbackMuxInput = {
    type: 2,
    voltage: 0
};
export const adcConfig = {
    ADMUX: 0x7c,
    ADCSRA: 0x7a,
    ADCSRB: 0x7b,
    ADCL: 0x78,
    ADCH: 0x79,
    DIDR0: 0x7e,
    adcInterrupt: 0x2a,
    numChannels: 8,
    muxInputMask: 0xf,
    muxChannels: atmega328Channels,
    adcReferences: [
        1,
        0,
        4,
        2
    ]
};
const ADPS_MASK = 0x7;
const ADIE = 0x8;
const ADIF = 0x10;
const ADSC = 0x40;
const ADEN = 0x80;
const MUX_MASK = 0x1f;
const ADLAR = 0x20;
const MUX5 = 0x8;
const REFS2 = 0x8;
const REFS_MASK = 0x3;
const REFS_SHIFT = 6;
export class AVRADC {
    cpu;
    config;
    channelValues;
    avcc = 5;
    aref = 5;
    onADCRead;
    converting = false;
    conversionCycles = 25;
    ADC;
    constructor(cpu, config){
        this.cpu = cpu;
        this.config = config;
        this.channelValues = new Array(this.config.numChannels);
        this.onADCRead = (input)=>{
            let voltage = 0;
            switch(input.type){
                case 2:
                    voltage = input.voltage;
                    break;
                case 0:
                    voltage = this.channelValues[input.channel] ?? 0;
                    break;
                case 1:
                    voltage = input.gain * ((this.channelValues[input.positiveChannel] || 0) - (this.channelValues[input.negativeChannel] || 0));
                    break;
                case 3:
                    voltage = 0.378125;
                    break;
            }
            const rawValue = voltage / this.referenceVoltage * 1024;
            const result = Math.min(Math.max(Math.floor(rawValue), 0), 1023);
            this.cpu.addClockEvent(()=>this.completeADCRead(result), this.sampleCycles);
        };
        this.ADC = {
            address: this.config.adcInterrupt,
            flagRegister: this.config.ADCSRA,
            flagMask: ADIF,
            enableRegister: this.config.ADCSRA,
            enableMask: ADIE
        };
        cpu.writeHooks[config.ADCSRA] = (value, oldValue)=>{
            if (value & ADEN && !(oldValue & ADEN)) {
                this.conversionCycles = 25;
            }
            cpu.data[config.ADCSRA] = value;
            cpu.updateInterruptEnable(this.ADC, value);
            if (!this.converting && value & ADSC) {
                if (!(value & ADEN)) {
                    this.cpu.addClockEvent(()=>this.completeADCRead(0), this.sampleCycles);
                    return true;
                }
                let channel = this.cpu.data[this.config.ADMUX] & MUX_MASK;
                if (cpu.data[config.ADCSRB] & MUX5) {
                    channel |= 0x20;
                }
                channel &= config.muxInputMask;
                const muxInput = config.muxChannels[channel] ?? fallbackMuxInput;
                this.converting = true;
                this.onADCRead(muxInput);
                return true;
            }
        };
    }
    completeADCRead(value) {
        const { ADCL, ADCH, ADMUX, ADCSRA } = this.config;
        this.converting = false;
        this.conversionCycles = 13;
        if (this.cpu.data[ADMUX] & ADLAR) {
            this.cpu.data[ADCL] = value << 6 & 0xff;
            this.cpu.data[ADCH] = value >> 2;
        } else {
            this.cpu.data[ADCL] = value & 0xff;
            this.cpu.data[ADCH] = value >> 8 & 0x3;
        }
        this.cpu.data[ADCSRA] &= ~ADSC;
        this.cpu.setInterruptFlag(this.ADC);
    }
    get prescaler() {
        const { ADCSRA } = this.config;
        const adcsra = this.cpu.data[ADCSRA];
        const adps = adcsra & ADPS_MASK;
        switch(adps){
            case 0:
            case 1:
                return 2;
            case 2:
                return 4;
            case 3:
                return 8;
            case 4:
                return 16;
            case 5:
                return 32;
            case 6:
                return 64;
            case 7:
            default:
                return 128;
        }
    }
    get referenceVoltageType() {
        const { ADMUX, adcReferences } = this.config;
        let refs = this.cpu.data[ADMUX] >> REFS_SHIFT & REFS_MASK;
        if (adcReferences.length > 4 && this.cpu.data[ADMUX] & REFS2) {
            refs |= 0x4;
        }
        return adcReferences[refs] ?? 4;
    }
    get referenceVoltage() {
        switch(this.referenceVoltageType){
            case 0:
                return this.avcc;
            case 1:
                return this.aref;
            case 2:
                return 1.1;
            case 3:
                return 2.56;
            default:
                return this.avcc;
        }
    }
    get sampleCycles() {
        return this.conversionCycles * this.prescaler;
    }
}
