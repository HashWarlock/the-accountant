'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'
import { Loader2, PenTool, Shield, ExternalLink, Copy, CheckCircle } from 'lucide-react'
import { CollapsibleDetails, DetailItem } from '@/components/ui/collapsible-details'
import { motion, AnimatePresence } from 'framer-motion'

interface SignMessageProps {
  userId?: string
}

export function SignMessage({ userId: defaultUserId }: SignMessageProps) {
  const [loading, setLoading] = useState(false)
  const [userId, setUserId] = useState(defaultUserId || '')
  const [message, setMessage] = useState('')
  const [signatureData, setSignatureData] = useState<any>(null)

  const handleSign = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      const response = await fetch(`/api/users/${userId}/sign`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Signing failed')
      }

      setSignatureData(data)
      toast.success('Message signed successfully!')
      
      // Show verification link in toast if available
      if (data.t16zVerificationUrl) {
        toast.info('Attestation generated! Check verification links below.')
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
            <PenTool className="h-8 w-8 text-primary" />
          </div>
        </motion.div>
        <div className="space-y-2">
          <h2 className="text-3xl font-bold text-black">Sign Message</h2>
          <p className="text-gray-700 max-w-md mx-auto">
            Cryptographically sign a message using your TEE-backed private key
          </p>
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2, duration: 0.5 }}
        className="bg-gray-50 backdrop-blur-sm rounded-2xl p-8 border border-gray-300"
      >
        <form onSubmit={handleSign} className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="sign-userId" className="flex items-center gap-2 text-black font-semibold">
              User ID
            </Label>
            <Input
              id="sign-userId"
              placeholder="alice"
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
              required
              disabled={loading}
              className="h-12 bg-white border-gray-300 focus:border-primary transition-colors text-black"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="message" className="flex items-center gap-2 text-black font-semibold">Message</Label>
            <Input
              id="message"
              placeholder="Hello, dstack!"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              required
              disabled={loading}
              className="h-12 bg-white border-gray-300 focus:border-primary transition-colors text-black"
            />
          </div>
          <Button type="submit" className="w-full h-12" variant="phala" disabled={loading}>
            {loading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            {loading ? 'Signing...' : 'Sign Message'}
          </Button>
        </form>
      </motion.div>

      <AnimatePresence>
        {signatureData && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            transition={{ duration: 0.3 }}
          >
            <CollapsibleDetails
              title="Message Signed Successfully!"
              summary={`"${signatureData.message}" • ${signatureData.signature.slice(0, 10)}...`}
              defaultOpen={true}
              icon={<CheckCircle className="h-6 w-6 text-primary" />}
              badge={
                <Badge variant="outline" className="border-primary/30 text-primary bg-primary/10">
                  Signed
                </Badge>
              }
              className="border-primary/30 bg-green-50"
            >
              <div className="grid gap-3">
                <DetailItem
                  label="Message"
                  value={`"${signatureData.message}"`}
                  onCopy={() => copyToClipboard(signatureData.message, 'Message')}
                />
                <DetailItem
                  label="Signature"
                  value={signatureData.signature}
                  onCopy={() => copyToClipboard(signatureData.signature, 'Signature')}
                  mono
                />
                <DetailItem
                  label="Signer Address"
                  value={signatureData.address}
                  onCopy={() => copyToClipboard(signatureData.address, 'Address')}
                  mono
                />
                {signatureData.publicKey && (
                  <DetailItem
                    label="Public Key"
                    value={signatureData.publicKey}
                    onCopy={() => copyToClipboard(signatureData.publicKey, 'Public Key')}
                    mono
                  />
                )}
              </div>

              <div className="text-sm text-gray-600 mt-2">
                Signed at: {new Date(signatureData.timestamp).toLocaleString()}
              </div>

              {/* Attestation Verification Links */}
              {(signatureData.phalaVerificationUrl || signatureData.t16zVerificationUrl) && (
                <Card className="border-primary/30 bg-green-50 shadow-lg">
                  <CardHeader className="pb-3">
                    <div className="flex items-center space-x-2">
                      <Shield className="h-5 w-5 text-primary" />
                      <CardTitle className="text-base font-bold text-black">TEE Attestation Generated</CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent className="pt-0 space-y-3">
                    <div className="flex flex-col gap-2">
                      {signatureData.t16zVerificationUrl && (
                        <Button variant="outline" size="sm" asChild className="border-gray-300 hover:border-primary hover:bg-green-50">
                          <a
                            href={signatureData.t16zVerificationUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="justify-start text-black"
                          >
                            <ExternalLink className="h-4 w-4 mr-2" />
                            Verify on t16z Explorer
                          </a>
                        </Button>
                      )}
                      {signatureData.phalaVerificationUrl && (
                        <Button variant="outline" size="sm" asChild className="border-gray-300 hover:border-primary hover:bg-green-50">
                          <a
                            href={signatureData.phalaVerificationUrl}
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
                    {signatureData.attestation?.checksum && (
                      <DetailItem
                        label="Attestation Checksum"
                        value={signatureData.attestation.checksum}
                        onCopy={() => copyToClipboard(signatureData.attestation.checksum, 'Checksum')}
                        mono
                      />
                    )}
                  </CardContent>
                </Card>
              )}

              <Alert className="border-primary/30 bg-yellow-50">
                <AlertDescription className="text-sm text-black">
                  <strong className="text-primary">💡 Tip:</strong> Copy the signature and use it in the Verify tab to test verification!
                </AlertDescription>
              </Alert>
            </CollapsibleDetails>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}