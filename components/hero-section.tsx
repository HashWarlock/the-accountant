"use client";

import { motion } from "framer-motion";
import { Shield, Lock, Cpu, ChevronDown } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export function HeroSection() {
  const scrollToContent = () => {
    window.scrollTo({ top: window.innerHeight * 0.8, behavior: "smooth" });
  };

  return (
    <section className="relative min-h-[80vh] flex items-center justify-center overflow-hidden bg-background">
      {/* Vibrant gradient background - Figma style */}
      <div className="absolute inset-0 bg-gradient-to-br from-purple-500/10 via-background to-primary/20" />
      <div className="absolute inset-0 bg-gradient-to-tr from-primary/10 via-transparent to-purple-500/10" />

      {/* Animated mesh pattern */}
      <div className="absolute inset-0">
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage: `repeating-linear-gradient(45deg, transparent, transparent 35px, hsl(var(--primary) / 0.1) 35px, hsl(var(--primary) / 0.1) 70px)`,
            backgroundSize: '100px 100px'
          }}
        />
      </div>

      {/* Floating particles animation */}
      <div className="absolute inset-0 overflow-hidden">
        {[...Array(6)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute w-2 h-2 bg-primary/30 rounded-full"
            initial={{
              x: (i * 320) % 1920,
              y: 1080,
            }}
            animate={{
              y: -20,
            }}
            transition={{
              duration: 15 + i * 2,
              repeat: Infinity,
              ease: "linear",
              delay: i * 0.8,
            }}
          />
        ))}
      </div>

      <div className="relative z-10 container max-w-6xl mx-auto px-4 py-20">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="text-center space-y-8"
        >
          {/* Security badges */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2, duration: 0.6 }}
            className="flex justify-center gap-3 flex-wrap"
          >
            <Badge variant="outline" className="px-3 py-1.5 border-primary bg-primary/10 text-black font-medium">
              <Shield className="w-3 h-3 mr-1.5" />
              Intel TDX TEE
            </Badge>
            <Badge variant="outline" className="px-3 py-1.5 border-primary bg-primary/10 text-black font-medium">
              <Lock className="w-3 h-3 mr-1.5" />
              Hardware Security
            </Badge>
            <Badge variant="outline" className="px-3 py-1.5 border-primary bg-primary/10 text-black font-medium">
              <Cpu className="w-3 h-3 mr-1.5" />
              Trusted Execution
            </Badge>
          </motion.div>

          {/* Main heading with gradient */}
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3, duration: 0.8 }}
            className="text-5xl md:text-7xl font-bold leading-tight"
          >
            <span className="text-black">
              AI Wallet
            </span>
            <br />
            <span className="text-primary">Copilot</span>
          </motion.h1>

          {/* Animated subheading */}
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5, duration: 0.8 }}
            className="text-xl md:text-2xl text-gray-700 max-w-3xl mx-auto leading-relaxed"
          >
            AI-powered wallet management with enterprise-grade security powered by{" "}
            <span className="text-primary font-semibold">Intel TDX TEE</span> technology.
            Intelligent automation with hardware-level security guarantees.
          </motion.p>

          {/* Feature highlights */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.7, duration: 0.8 }}
            className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl mx-auto pt-8"
          >
            {[
              {
                title: "Deterministic Keys",
                description: "Reproducible key generation within secure enclaves",
              },
              {
                title: "Remote Attestation",
                description: "Cryptographic proof of TEE execution environment",
              },
              {
                title: "Audit Trail",
                description: "Complete transparency with verifiable attestation quotes",
              },
            ].map((feature, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.9 + index * 0.1, duration: 0.6 }}
                className="bg-secondary/30 backdrop-blur-sm rounded-xl p-6 border border-border"
              >
                <h3 className="text-black font-semibold mb-2">{feature.title}</h3>
                <p className="text-sm text-gray-600">{feature.description}</p>
              </motion.div>
            ))}
          </motion.div>

          {/* Scroll indicator */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.2, duration: 0.8 }}
            className="pt-12"
          >
            <button
              onClick={scrollToContent}
              className="inline-flex flex-col items-center gap-2 text-gray-600 hover:text-primary transition-colors cursor-pointer"
            >
              <span className="text-sm font-medium">Get Started</span>
              <motion.div
                animate={{ y: [0, 5, 0] }}
                transition={{ duration: 1.5, repeat: Infinity }}
              >
                <ChevronDown className="w-5 h-5" />
              </motion.div>
            </button>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}