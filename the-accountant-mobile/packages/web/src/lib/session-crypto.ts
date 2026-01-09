import nacl from 'tweetnacl'
import { encodeBase64, decodeBase64 } from 'tweetnacl-util'

/**
 * SessionCrypto - E2E encryption using TweetNaCl box (X25519 + XSalsa20 + Poly1305)
 *
 * This class handles client-side encryption for WebSocket communication.
 * Keys can be:
 * 1. Generated fresh for a new session
 * 2. Derived from a wallet signature seed (for deterministic keys)
 *
 * The server's public key must be set before encryption/decryption.
 */
export class SessionCrypto {
  private keyPair: nacl.BoxKeyPair
  private serverPublicKey: Uint8Array | null = null

  /**
   * Create a new SessionCrypto instance
   *
   * @param seed - Optional 32-byte seed for deterministic key derivation.
   *               Can be derived from wallet signature using deriveSessionSeed()
   */
  constructor(seed?: Uint8Array) {
    if (seed) {
      // Derive keypair from seed (must be 32 bytes)
      if (seed.length !== 32) {
        throw new Error('Seed must be exactly 32 bytes')
      }
      this.keyPair = nacl.box.keyPair.fromSecretKey(seed)
    } else {
      // Generate random keypair
      this.keyPair = nacl.box.keyPair()
    }
  }

  /**
   * Set the server's public key for encryption/decryption
   *
   * @param pubKey - Base64-encoded public key from server
   */
  setServerKey(pubKey: string): void {
    this.serverPublicKey = decodeBase64(pubKey)
    if (this.serverPublicKey.length !== 32) {
      throw new Error('Invalid server public key length')
    }
  }

  /**
   * Check if server key is configured
   */
  hasServerKey(): boolean {
    return this.serverPublicKey !== null
  }

  /**
   * Get this instance's public key (to send to server)
   */
  get publicKey(): string {
    return encodeBase64(this.keyPair.publicKey)
  }

  /**
   * Get the raw public key bytes
   */
  get publicKeyBytes(): Uint8Array {
    return this.keyPair.publicKey
  }

  /**
   * Encrypt a message for the server
   *
   * @param message - Plain text message to encrypt
   * @returns Base64-encoded ciphertext (nonce || encrypted)
   * @throws Error if server key not set
   */
  encrypt(message: string): string {
    if (!this.serverPublicKey) {
      throw new Error('Server public key not set. Call setServerKey() first.')
    }

    const messageBytes = new TextEncoder().encode(message)
    const nonce = nacl.randomBytes(nacl.box.nonceLength) // 24 bytes

    const encrypted = nacl.box(
      messageBytes,
      nonce,
      this.serverPublicKey,
      this.keyPair.secretKey
    )

    if (!encrypted) {
      throw new Error('Encryption failed')
    }

    // Concatenate nonce + ciphertext
    const combined = new Uint8Array(nonce.length + encrypted.length)
    combined.set(nonce)
    combined.set(encrypted, nonce.length)

    return encodeBase64(combined)
  }

  /**
   * Decrypt a message from the server
   *
   * @param ciphertext - Base64-encoded ciphertext (nonce || encrypted)
   * @returns Decrypted plain text
   * @throws Error if decryption fails or server key not set
   */
  decrypt(ciphertext: string): string {
    if (!this.serverPublicKey) {
      throw new Error('Server public key not set. Call setServerKey() first.')
    }

    const data = decodeBase64(ciphertext)

    if (data.length < nacl.box.nonceLength + nacl.box.overheadLength) {
      throw new Error('Ciphertext too short')
    }

    const nonce = data.slice(0, nacl.box.nonceLength)
    const encrypted = data.slice(nacl.box.nonceLength)

    const decrypted = nacl.box.open(
      encrypted,
      nonce,
      this.serverPublicKey,
      this.keyPair.secretKey
    )

    if (!decrypted) {
      throw new Error('Decryption failed - invalid ciphertext or wrong key')
    }

    return new TextDecoder().decode(decrypted)
  }

  /**
   * Sign a message with the session's secret key (for authentication)
   * Note: This uses the box secret key for EdDSA signing
   *
   * @param message - Message to sign
   * @returns Base64-encoded signature
   */
  sign(message: string): string {
    const messageBytes = new TextEncoder().encode(message)
    // Derive signing keypair from box secret key
    const signKeyPair = nacl.sign.keyPair.fromSeed(
      this.keyPair.secretKey.slice(0, 32)
    )
    const signature = nacl.sign.detached(messageBytes, signKeyPair.secretKey)
    return encodeBase64(signature)
  }

  /**
   * Verify a signature
   *
   * @param message - Original message
   * @param signature - Base64-encoded signature
   * @param publicKey - Base64-encoded public key of signer
   * @returns true if signature is valid
   */
  static verify(message: string, signature: string, publicKey: string): boolean {
    try {
      const messageBytes = new TextEncoder().encode(message)
      const signatureBytes = decodeBase64(signature)
      const publicKeyBytes = decodeBase64(publicKey)

      return nacl.sign.detached.verify(
        messageBytes,
        signatureBytes,
        publicKeyBytes
      )
    } catch {
      return false
    }
  }

  /**
   * Clear sensitive key material
   */
  destroy(): void {
    // Overwrite secret key with zeros
    this.keyPair.secretKey.fill(0)
    this.serverPublicKey = null
  }
}

/**
 * Derive a 32-byte session seed from a wallet signature
 *
 * This allows deterministic session key derivation from the user's
 * TEE-backed wallet, providing consistent E2E encryption keys
 * tied to the user's identity.
 *
 * @param signature - Wallet signature of a challenge message
 * @returns 32-byte seed for SessionCrypto constructor
 */
export function deriveSessionSeed(signature: string): Uint8Array {
  // Decode signature (could be hex or base64)
  let signatureBytes: Uint8Array

  if (signature.startsWith('0x')) {
    // Ethereum hex signature
    const hex = signature.slice(2)
    signatureBytes = new Uint8Array(
      hex.match(/.{1,2}/g)!.map((byte) => parseInt(byte, 16))
    )
  } else {
    // Try base64
    try {
      signatureBytes = decodeBase64(signature)
    } catch {
      // Fallback to UTF-8 encoding
      signatureBytes = new TextEncoder().encode(signature)
    }
  }

  // Hash the signature to get exactly 32 bytes
  return nacl.hash(signatureBytes).slice(0, 32)
}

/**
 * Generate a challenge message for session authentication
 *
 * @param sessionId - Session identifier
 * @param timestamp - Optional timestamp (defaults to now)
 * @returns Challenge string to be signed by wallet
 */
export function generateSessionChallenge(
  sessionId: string,
  timestamp?: number
): string {
  const ts = timestamp || Date.now()
  return `accountant-session:${sessionId}:${ts}`
}

/**
 * Create a session crypto instance from wallet signature
 *
 * Convenience function that combines deriveSessionSeed and SessionCrypto creation.
 *
 * @param walletSignature - Signature from wallet.signMessage(challenge)
 * @returns SessionCrypto instance with deterministic keys
 */
export function createSessionCrypto(walletSignature: string): SessionCrypto {
  const seed = deriveSessionSeed(walletSignature)
  return new SessionCrypto(seed)
}

/**
 * Encrypt a JSON payload for transmission
 *
 * @param crypto - SessionCrypto instance
 * @param data - Object to encrypt
 * @returns Base64-encoded encrypted JSON
 */
export function encryptPayload(
  crypto: SessionCrypto,
  data: Record<string, unknown>
): string {
  const json = JSON.stringify(data)
  return crypto.encrypt(json)
}

/**
 * Decrypt a JSON payload from server
 *
 * @param crypto - SessionCrypto instance
 * @param ciphertext - Base64-encoded encrypted JSON
 * @returns Decrypted object
 */
export function decryptPayload<T = Record<string, unknown>>(
  crypto: SessionCrypto,
  ciphertext: string
): T {
  const json = crypto.decrypt(ciphertext)
  return JSON.parse(json) as T
}
