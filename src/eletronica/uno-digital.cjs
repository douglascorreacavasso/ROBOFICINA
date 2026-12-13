'use strict';
const { CPU, avrInstruction, AVRIOPort, portBConfig, portCConfig, portDConfig, PinState } = require('../../terceiros/avr8js/dist/cjs/index.js');

// ATmega328P digital GPIO only. No analog circuit or physical device access.
class UnoDigital {
  constructor(words) {
    if (!(Array.isArray(words) || words instanceof Uint16Array) ||
        words.length < 1 || words.length > 16384 ||
        Array.from(words).some(w => !Number.isInteger(w) || w < 0 || w > 65535)) {
      throw new RangeError('Firmware must contain 1..16384 valid AVR words');
    }
    this.loadedWords = words.length;
    const flash = new Uint16Array(16384).fill(0xffff);
    flash.set(words);
    this.cpu = new CPU(flash, 2048);
    this.ports = [
      [new AVRIOPort(this.cpu, portDConfig), portDConfig],
      [new AVRIOPort(this.cpu, portBConfig), portBConfig],
      [new AVRIOPort(this.cpu, portCConfig), portCConfig],
    ];
  }
  pin(n) {
    if (!Number.isInteger(n) || n < 0 || n > 19) throw new RangeError('Pin must be 0..19');
    const i = n < 8 ? 0 : n < 14 ? 1 : 2;
    const [port, config] = this.ports[i];
    return { port, config, bit: n - [0, 8, 14][i] };
  }
  driveInput(n, value) {
    if (typeof value !== 'boolean') throw new TypeError('Input must be boolean');
    const { port, bit } = this.pin(n);
    if (![PinState.Input, PinState.InputPullUp].includes(port.pinState(bit))) {
      throw new Error('Cannot drive an output pin');
    }
    port.setPin(bit, value);
  }
  readPin(n) {
    const { port, config, bit } = this.pin(n);
    return { mode: PinState[port.pinState(bit)], level: (this.cpu.readData(config.PIN) >> bit) & 1 };
  }
  step(count = 1) {
    if (!Number.isInteger(count) || count < 1 || count > 100000) throw new RangeError('Steps must be 1..100000');
    let executed = 0;
    while (executed < count && this.cpu.pc < this.loadedWords) {
      avrInstruction(this.cpu);
      this.cpu.tick();
      executed++;
    }
    return { executed, pc: this.cpu.pc, cycles: this.cpu.cycles,
      virtualSeconds: this.cpu.cycles / 16000000, halted: this.cpu.pc >= this.loadedWords };
  }
}
module.exports = { UnoDigital };
