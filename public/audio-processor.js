// AudioWorkletProcessor for capturing and downsampling audio to 16kHz int16 PCM
class PCMCaptureProcessor extends AudioWorkletProcessor {
    constructor() {
        super();
        this.targetSampleRate = 16000;
        this.buffer = [];
    }

    process(inputs, outputs, parameters) {
        const input = inputs[0];
        if (input.length > 0) {
            const channelData = input[0]; // Mono
            
            // Basic resampling (assuming input is 48kHz or 44.1kHz)
            // For simplicity in this demo, we'll just send raw floats to the main thread
            // and do proper resampling there if needed, OR do simple decimation here.
            
            const ratio = sampleRate / this.targetSampleRate;
            const outLen = Math.floor(channelData.length / ratio);
            const int16Data = new Int16Array(outLen);
            for (let i = 0; i < outLen; i++) {
                const s = Math.max(-1, Math.min(1, channelData[Math.floor(i * ratio)]));
                int16Data[i] = s < 0 ? s * 0x8000 : s * 0x7FFF;
            }

            // Send back to main thread
            this.port.postMessage(int16Data.buffer, [int16Data.buffer]);
        }
        return true;
    }
}

registerProcessor('pcm-capture-processor', PCMCaptureProcessor);
