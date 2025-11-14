'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { toast } from 'sonner'
import { Loader2, Shield, CheckCircle, X, ExternalLink, Copy } from 'lucide-react'
import { CollapsibleDetails, DetailItem } from '@/components/ui/collapsible-details'
import { motion, AnimatePresence } from 'framer-motion'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription } from '@/components/ui/alert'

export function VerifySignature() {
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [signature, setSignature] = useState('')
  const [addressOrUserId, setAddressOrUserId] = useState('')
  const [verificationResult, setVerificationResult] = useState<any>(null)

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setVerificationResult(null)

    try {
      const body: any = { message, signature }
      
      if (addressOrUserId.startsWith('0x')) {
        body.address = addressOrUserId
      } else {
        body.userId = addressOrUserId
      }

      const response = await fetch('/api/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Verification failed')
      }

      setVerificationResult(data)
      if (data.valid) {
        toast.success('Signature is valid!')
        if (data.t16zVerificationUrl) {
          toast.info('Attestation generated! Check verification links below.')
        }
      } else {
        toast.error('Signature is invalid!')
      }
    } catch (error: any) {
      toast.error(error.message)
    } finally {
      setLoading(false)
    }
  }

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text)
    toast.success(`${label} copied to clipboard`)
  }

  return (
    <div className="space-y-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="text-center space-y-6"
      >
        <motion.div
          initial={{ scale: 0.8 }}
          animate={{ scale: 1 }}
          transition={{ duration: 0.3 }}
          className="flex justify-center"
        >
          <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-primary/20 to-primary/10 backdrop-blur-sm flex items-center justify-center border border-primary/30 shadow-lg shadow-phala-lime/20">
            <Shield className="h-8 w-8 text-primary" />
          </div>
        </motion.div>
        <div className="space-y-2">
          <h2 className="text-3xl font-bold text-black">Verify Signature</h2>
          <p className="text-gray-700 max-w-md mx-auto">
            Verify a cryptographic signature using an address or user ID
          </p>
        </div>
      </motion.div>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2, duration: 0.5 }}
        className="bg-gray-50 backdrop-blur-sm rounded-2xl p-8 border border-gray-300"
      >
        <form onSubmit={handleVerify} className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="verify-message" className="flex items-center gap-2 text-black font-semibold">Message</Label>
            <Input
              id="verify-message"
              placeholder="Hello, dstack!"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              required
              disabled={loading}
              className="h-12 bg-white border-gray-300 focus:border-primary transition-colors text-black"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="signature" className="flex items-center gap-2 text-black font-semibold">Signature</Label>
            <Input
              id="signature"
              placeholder="0x..."
              value={signature}
              onChange={(e) => setSignature(e.target.value)}
              required
              disabled={loading}
              className="h-12 bg-white border-gray-300 focus:border-primary transition-colors text-black"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="addressOrUserId" className="flex items-center gap-2 text-black font-semibold">Address or User ID</Label>
            <Input
              id="addressOrUserId"
              placeholder="0x... or alice"
              value={addressOrUserId}
              onChange={(e) => setAddressOrUserId(e.target.value)}
              required
              disabled={loading}
              className="h-12 bg-white border-gray-300 focus:border-primary transition-colors text-black"
            />
          </div>
          <Button type="submit" className="w-full h-12" variant="phala" disabled={loading}>
            {loading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            {loading ? 'Verifying...' : 'Verify Signature'}
          </Button>
        </form>
      </motion.div>

      <AnimatePresence>
        {verificationResult && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            transition={{ duration: 0.3 }}
          >
            <CollapsibleDetails
              title={verificationResult.valid ? 'Signature Valid' : 'Signature Invalid'}
              summary={verificationResult.valid ? `Verified: ${verificationResult.expectedAddress.slice(0, 6)}...${verificationResult.expectedAddress.slice(-4)}` : 'Verification failed'}
              defaultOpen={true}
              icon={
                verificationResult.valid ? (
                  <CheckCircle className="h-6 w-6 text-primary" />
                ) : (
                  <X className="h-6 w-6 text-red-500" />
                )
              }
              badge={
                <Badge
                  variant="outline"
                  className={verificationResult.valid ? "border-primary/30 text-white bg-primary" : "border-red-500/30 text-red-500 bg-red-500/10"}
                >
                  {verificationResult.valid ? 'Valid' : 'Invalid'}
                </Badge>
              }
              className={verificationResult.valid ? "border-primary/30 bg-green-50" : "border-red-500/30 bg-red-50"}
            >
              <div className="grid gap-3">
                <DetailItem
                  label="Message"
                  value={`"${verificationResult.message}"`}
                  onCopy={() => copyToClipboard(verificationResult.message, 'Message')}
                />
                <DetailItem
                  label="Signature"
                  value={verificationResult.signature}
                  onCopy={() => copyToClipboard(verificationResult.signature, 'Signature')}
                  mono
                />

                {verificationResult.valid && (
                  <>
                    <DetailItem
                      label="Verified Address"
                      value={verificationResult.expectedAddress}
                      onCopy={() => copyToClipboard(verificationResult.expectedAddress, 'Address')}
                      mono
                    />
                    {verificationResult.userId && (
                      <DetailItem
                        label="User ID"
                        value={verificationResult.userId}
                        onCopy={() => copyToClipboard(verificationResult.userId, 'User ID')}
                      />
                    )}
                  </>
                )}
              </div>

              {verificationResult.valid && (
                <div className="text-sm text-gray-600">
                  Verified at: {new Date(verificationResult.timestamp).toLocaleString()}
                </div>
              )}

              {/* Attestation Verification Links */}
              {verificationResult.valid && (verificationResult.phalaVerificationUrl || verificationResult.t16zVerificationUrl) && (
                <Card className="border-primary/30 bg-green-50 shadow-lg">
                  <CardHeader className="pb-3">
                    <div className="flex items-center space-x-2">
                      <Shield className="h-5 w-5 text-primary" />
                      <CardTitle className="text-base font-bold text-black">TEE Attestation Generated</CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent className="pt-0 space-y-3">
                    <div className="flex flex-col gap-2">
                      {verificationResult.t16zVerificationUrl && (
                        <Button variant="outline" size="sm" asChild className="border-gray-300 hover:border-primary hover:bg-green-50">
                          <a
                            href={verificationResult.t16zVerificationUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="justify-start text-black"
                          >
                            <ExternalLink className="h-4 w-4 mr-2" />
                            Verify on t16z Explorer
                          </a>
                        </Button>
                      )}
                      {verificationResult.phalaVerificationUrl && (
                        <Button variant="outline" size="sm" asChild className="border-gray-300 hover:border-primary hover:bg-green-50">
                          <a
                            href={verificationResult.phalaVerificationUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="justify-start text-black"
                          >
                            <ExternalLink className="h-4 w-4 mr-2" />
                            Verify on Phala Cloud
                          </a>
                        </Button>
                      )}
                    </div>
                    {verificationResult.attestation?.checksum && (
                      <DetailItem
                        label="Attestation Checksum"
                        value={verificationResult.attestation.checksum}
                        onCopy={() => copyToClipboard(verificationResult.attestation.checksum, 'Checksum')}
                        mono
                      />
                    )}
                  </CardContent>
                </Card>
              )}
            </CollapsibleDetails>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}