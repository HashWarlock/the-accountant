"use client";

import { SignupForm } from "@/components/signup-form";
import { SignMessage } from "@/components/sign-message";
import { VerifySignature } from "@/components/verify-signature";
import { UserList } from "@/components/user-list";
import { AuditLogViewer } from "@/components/audit-log-viewer";
import { AttestationVerifier } from "@/components/attestation-verifier";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { motion, AnimatePresence } from "framer-motion";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Shield, Wallet, FileText, Users, Search } from "lucide-react";
import { HeroSection } from "@/components/hero-section";
import { Footer } from "@/components/footer";
import { Toaster } from "@/components/ui/toast";
import { useState } from "react";
import Image from "next/image";

export default function Home() {
  const [currentUserId, setCurrentUserId] = useState<string>("");

  const handleSignupSuccess = (data: any) => {
    setCurrentUserId(data.userId);
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Hero Section */}
      <HeroSection />

      {/* Main Content */}
      <main className="flex justify-center px-4 pb-16">
        <div className="w-full max-w-5xl">
          {/* Tab Navigation - Core Element */}
          <div className="flex flex-wrap justify-center gap-2 mb-12">
            <Tabs defaultValue="signup" className="w-full">
              <TabsList className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 w-full max-w-4xl mx-auto bg-white/90 backdrop-blur-sm rounded-2xl p-3 gap-2 h-auto border-2 border-primary/30 shadow-lg">
                <TabsTrigger
                  value="signup"
                  className="flex flex-col items-center justify-center gap-2 py-3 px-3 rounded-xl text-gray-700 text-base hover:text-black hover:bg-gray-100 data-[state=active]:bg-primary data-[state=active]:text-black data-[state=active]:font-bold data-[state=active]:shadow-md transition-all duration-200"
                >
                  <Wallet className="h-6 w-6" />
                  <span className="text-sm font-semibold">Create</span>
                </TabsTrigger>
                <TabsTrigger
                  value="sign"
                  className="flex flex-col items-center justify-center gap-2 py-3 px-3 rounded-xl text-gray-700 text-base hover:text-black hover:bg-gray-100 data-[state=active]:bg-primary data-[state=active]:text-black data-[state=active]:font-bold data-[state=active]:shadow-md transition-all duration-200"
                >
                  <FileText className="h-6 w-6" />
                  <span className="text-sm font-semibold">Sign</span>
                </TabsTrigger>
                <TabsTrigger
                  value="verify"
                  className="flex flex-col items-center justify-center gap-2 py-3 px-3 rounded-xl text-gray-700 text-base hover:text-black hover:bg-gray-100 data-[state=active]:bg-primary data-[state=active]:text-black data-[state=active]:font-bold data-[state=active]:shadow-md transition-all duration-200"
                >
                  <Shield className="h-6 w-6" />
                  <span className="text-sm font-semibold">Verify</span>
                </TabsTrigger>
                <TabsTrigger
                  value="users"
                  className="flex flex-col items-center justify-center gap-2 py-3 px-3 rounded-xl text-gray-700 text-base hover:text-black hover:bg-gray-100 data-[state=active]:bg-primary data-[state=active]:text-black data-[state=active]:font-bold data-[state=active]:shadow-md transition-all duration-200"
                >
                  <Users className="h-6 w-6" />
                  <span className="text-sm font-semibold">Users</span>
                </TabsTrigger>
                <TabsTrigger
                  value="audit"
                  className="flex flex-col items-center justify-center gap-2 py-3 px-3 rounded-xl text-gray-700 text-base hover:text-black hover:bg-gray-100 data-[state=active]:bg-primary data-[state=active]:text-black data-[state=active]:font-bold data-[state=active]:shadow-md transition-all duration-200"
                >
                  <Search className="h-6 w-6" />
                  <span className="text-sm font-semibold">Audit</span>
                </TabsTrigger>
                <TabsTrigger
                  value="attestation"
                  className="flex flex-col items-center justify-center gap-2 py-3 px-3 rounded-xl text-gray-700 text-base hover:text-black hover:bg-gray-100 data-[state=active]:bg-primary data-[state=active]:text-black data-[state=active]:font-bold data-[state=active]:shadow-md transition-all duration-200"
                >
                  <Shield className="h-6 w-6" />
                  <span className="text-sm font-semibold">Attest</span>
                </TabsTrigger>
              </TabsList>

              {/* Content Area */}
              <AnimatePresence mode="wait">
              <div className="mt-8">
                <TabsContent value="signup" className="m-0 flex justify-center px-4">
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    transition={{ duration: 0.3 }}
                    className="w-full max-w-md"
                  >
                    <SignupForm onSuccess={handleSignupSuccess} />
                  </motion.div>
                </TabsContent>

                <TabsContent value="sign" className="m-0 flex justify-center px-4">
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    transition={{ duration: 0.3 }}
                    className="w-full max-w-md"
                  >
                    <SignMessage userId={currentUserId} />
                  </motion.div>
                </TabsContent>

                <TabsContent value="verify" className="m-0 flex justify-center px-4">
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    transition={{ duration: 0.3 }}
                    className="w-full max-w-md"
                  >
                    <VerifySignature />
                  </motion.div>
                </TabsContent>

                <TabsContent value="users" className="m-0 flex justify-center">
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    transition={{ duration: 0.3 }}
                    className="w-full max-w-2xl"
                  >
                    <UserList />
                  </motion.div>
                </TabsContent>

                <TabsContent value="audit" className="m-0 flex justify-center">
                  {currentUserId ? (
                    <AuditLogViewer userId={currentUserId} />
                  ) : (
                    <div className="text-center space-y-8 py-12">
                      <div className="w-20 h-20 rounded-2xl bg-secondary/50 backdrop-blur-sm flex items-center justify-center mx-auto">
                        <Search className="h-10 w-10 text-primary" />
                      </div>
                      <div className="space-y-4">
                        <h3 className="text-2xl font-bold text-foreground">
                          View Audit Logs
                        </h3>
                        <p className="text-muted-foreground max-w-md mx-auto">
                          Enter a User ID to view detailed audit logs and
                          transaction history for secure operations
                        </p>
                      </div>
                      <div className="flex space-x-3 max-w-sm mx-auto">
                        <Input
                          placeholder="Enter User ID"
                          className="flex-1 h-12 bg-background border-border focus:border-primary"
                          onKeyDown={(e) => {
                            if (e.key === "Enter" && e.currentTarget.value) {
                              setCurrentUserId(e.currentTarget.value);
                            }
                          }}
                        />
                        <Button
                          className="h-12 px-6"
                          onClick={(e) => {
                            const input = e.currentTarget
                              .previousElementSibling as HTMLInputElement;
                            if (input?.value) {
                              setCurrentUserId(input.value);
                            }
                          }}
                        >
                          View Logs
                        </Button>
                      </div>
                    </div>
                  )}
                </TabsContent>

                <TabsContent
                  value="attestation"
                  className="m-0 flex justify-center"
                >
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    transition={{ duration: 0.3 }}
                    className="w-full max-w-md"
                  >
                    <AttestationVerifier />
                  </motion.div>
                </TabsContent>
              </div>
              </AnimatePresence>
            </Tabs>
          </div>
        </div>
      </main>

      {/* Footer */}
      <Footer />

      <Toaster />
    </div>
  );
}
