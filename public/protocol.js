// Doubao Realtime API Binary Protocol Implementation
// Refer to API Docs for details.

class DoubaoProtocol {
    static MESSAGE_TYPES = {
        FULL_CLIENT_REQUEST: 0b0001,
        FULL_SERVER_RESPONSE: 0b1001,
        AUDIO_ONLY_REQUEST: 0b0010,
        AUDIO_ONLY_RESPONSE: 0b1011,
        ERROR_INFORMATION: 0b1111
    };

    static SERIALIZATION = {
        RAW: 0b0000,
        JSON: 0b0001
    };

    static COMPRESSION = {
        NONE: 0b0000,
        GZIP: 0b0001
    };

    // Helper: string to utf8 bytes
    static strToBytes(str) {
        return new TextEncoder().encode(str);
    }

    // Helper: bytes to string
    static bytesToStr(bytes) {
        return new TextDecoder().decode(bytes);
    }

    // Serialize a message to ArrayBuffer
    static serializeMessage(messageType, specificFlags, serialization, payload, eventId = null, sessionId = null) {
        let headerSize = 4;
        let optionalSize = 0;
        
        let hasEventId = (specificFlags & 0b0100) !== 0;
        if (hasEventId && eventId !== null) {
            optionalSize += 4;
        }

        // If it's a Session event (Event ID >= 100 && Event ID < 200), we must include session_id size and session_id
        // Session 级事件：100-199 为 Session 生命周期；200 TaskRequest 上传音频也需 sessionId
        let isSessionEvent = (eventId !== null && eventId >= 100) || (sessionId !== null);
        let sessionIdBytes = null;
        if (isSessionEvent && sessionId) {
            sessionIdBytes = this.strToBytes(sessionId);
            optionalSize += 4 + sessionIdBytes.length;
        }

        let payloadBytes = new Uint8Array(0);
        if (payload) {
            if (typeof payload === 'string') {
                payloadBytes = this.strToBytes(payload);
            } else if (payload instanceof Uint8Array || payload instanceof ArrayBuffer) {
                payloadBytes = new Uint8Array(payload);
            }
        }

        let totalSize = headerSize + optionalSize + 4 + payloadBytes.length; // +4 for payload size
        let buffer = new ArrayBuffer(totalSize);
        let view = new DataView(buffer);
        let offset = 0;

        // 1. Header (4 bytes)
        view.setUint8(offset++, 0x11); // Version 1, Header Size 1 (4 bytes)
        view.setUint8(offset++, (messageType << 4) | specificFlags);
        view.setUint8(offset++, (serialization << 4) | this.COMPRESSION.NONE);
        view.setUint8(offset++, 0x00); // Reserved

        // 2. Optional Fields
        if (hasEventId && eventId !== null) {
            view.setUint32(offset, eventId);
            offset += 4;
        }

        if (isSessionEvent && sessionIdBytes) {
            view.setUint32(offset, sessionIdBytes.length);
            offset += 4;
            new Uint8Array(buffer, offset, sessionIdBytes.length).set(sessionIdBytes);
            offset += sessionIdBytes.length;
        }

        // 3. Payload Size
        view.setUint32(offset, payloadBytes.length);
        offset += 4;

        // 4. Payload
        if (payloadBytes.length > 0) {
            new Uint8Array(buffer, offset, payloadBytes.length).set(payloadBytes);
        }

        return buffer;
    }

    // Deserialize a message from ArrayBuffer
    static deserializeMessage(buffer) {
        let view = new DataView(buffer);
        let offset = 0;

        // 1. Header
        let byte0 = view.getUint8(offset++);
        let byte1 = view.getUint8(offset++);
        let byte2 = view.getUint8(offset++);
        let byte3 = view.getUint8(offset++);

        let messageType = byte1 >> 4;
        let specificFlags = byte1 & 0x0F;
        let serialization = byte2 >> 4;

        // 2. Optional Fields
        let errorCode = null;
        if (messageType === this.MESSAGE_TYPES.ERROR_INFORMATION) {
            errorCode = view.getUint32(offset);
            offset += 4;
        }

        let sequence = null;
        let seqFlag = specificFlags & 0b0011;
        if (seqFlag !== 0) {
            sequence = view.getInt32(offset);
            offset += 4;
        }

        let eventId = null;
        if ((specificFlags & 0b0100) !== 0) {
            eventId = view.getUint32(offset);
            offset += 4;
        }

        let sessionId = null;
        
        // Use remaining length heuristic to safely parse session_id if present
        // We know that after optional fields, there is EXACTLY 4 bytes (payloadSize) + payloadSize bytes of payload.
        let remaining = buffer.byteLength - offset;
        
        // Read next 4 bytes, it could be payloadSize OR sessionIdSize (or connectIdSize)
        if (remaining >= 4) {
            let next4 = view.getUint32(offset);
            if (4 + next4 === remaining) {
                // This is exactly the payload size! No session ID or connect ID.
                // Do nothing here, we will read payload size later.
            } else if (remaining >= 4 + next4 + 4) {
                // It might be sessionIdSize or connectIdSize
                // Let's check if after skipping next4 bytes, the NEXT 4 bytes exactly match the remaining payload size
                let possiblePayloadSize = view.getUint32(offset + 4 + next4);
                if (4 + next4 + 4 + possiblePayloadSize === remaining) {
                    // It is a sessionId or connectId!
                    let idSize = next4;
                    offset += 4;
                    sessionId = this.bytesToStr(new Uint8Array(buffer, offset, idSize)); // We'll just call it sessionId for both
                    offset += idSize;
                }
            }
        }

        // 3. Payload Size
        let payloadSize = view.getUint32(offset);
        offset += 4;

        // 4. Payload
        let payload = null;
        if (payloadSize > 0) {
            let payloadBytes = new Uint8Array(buffer, offset, payloadSize);
            if (serialization === this.SERIALIZATION.JSON) {
                let jsonStr = this.bytesToStr(payloadBytes);
                try {
                    payload = JSON.parse(jsonStr);
                } catch (e) {
                    console.error("JSON Parse Error on payload:", jsonStr, "Bytes:", payloadBytes);
                    console.error("Header info:", {messageType, specificFlags, serialization, eventId, errorCode, sequence});
                    console.error("Raw Buffer:", new Uint8Array(buffer));
                    throw e;
                }
            } else {
                payload = payloadBytes; // Raw binary (e.g. audio)
            }
        }

        return {
            messageType,
            eventId,
            sessionId,
            errorCode,
            sequence,
            payload
        };
    }
}

// Make it available globally
window.DoubaoProtocol = DoubaoProtocol;
