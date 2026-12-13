// @ts-nocheck
"use client";

import React from "react";
import { motion } from "framer-motion";

export default function WhyChooseUsCryptocalc({ className }: { className?: string }) {
  const styles = ".why-section{position:relative;width:100%;padding:100px 20px 80px 20px;background-color:#190802;font-family:'Jura',system-ui,-apple-system,sans-serif;display:flex;flex-direction:column;align-items:center}.why-title-area{text-align:center;margin-bottom:60px;z-index:10}.why-title{font-size:46px;font-weight:700;color:#FFFFFE;letter-spacing:-1px;margin:0 0 16px 0;line-height:1.2}.orange-highlight{color:#EE4901;font-weight:700}.why-subtitle{font-size:16px;color:#95A2B9;line-height:1.6;margin:0}.why-grid-container{width:100%;max-width:1200px;z-index:10;position:relative;display:grid;grid-template-columns:repeat(6,1fr);gap:20px}.why-card{background-color:rgba(238,73,1,0.03);border-radius:16px;padding:24px;display:flex;flex-direction:column}.span-2{grid-column:span 2}.span-3{grid-column:span 3}.card-header-icon{width:48px;height:48px;border-radius:12px;display:flex;align-items:center;justify-content:center;flex-shrink:0}.card-title{font-size:14px;font-weight:700;color:#FFFFFE;margin:0 0 8px 0;text-transform:uppercase;letter-spacing:1.5px;line-height:1.4}.card-desc{font-size:13px;color:#95A2B9;line-height:1.6;margin:0}@keyframes revealChart{0%{clip-path:inset(0 100% 0 0)}40%{clip-path:inset(0 0 0 0)}100%{clip-path:inset(0 0 0 0)}}@keyframes spinSlow{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}.spin-slow{animation:spinSlow 15s linear infinite}@keyframes floatUp{0%,100%{transform:translateY(0)}50%{transform:translateY(-10px)}}.float-anim{animation:floatUp 3s ease-in-out infinite}@keyframes pulseGlow{0%,100%{filter:drop-shadow(0 0 10px rgba(238,73,1,0.2));transform:scale(1)}50%{filter:drop-shadow(0 0 25px rgba(238,73,1,0.6));transform:scale(1.05)}}.shield-glow{animation:pulseGlow 4s ease-in-out infinite}@media (max-width:1024px){.why-grid-container{grid-template-columns:1fr}.span-2,.span-3{grid-column:span 1}}@media (max-width:768px){.why-title{font-size:36px}.why-section{padding:80px 16px 60px 16px}.why-card{padding:20px}.why-grid-container > div:nth-child(4){flex-direction:column !important;gap:20px !important}.why-grid-container > div:nth-child(5) > div:nth-child(1){flex-direction:column !important;gap:20px !important}.why-grid-container > div:nth-child(5) > div:nth-child(2){flex-direction:column !important;align-items:flex-start !important;gap:16px !important}}@media (max-width:480px){.why-title{font-size:32px}.why-card{padding:16px}}";

  const coins = [
    { sym: "btc", name: "Bitcoin", price: "$ 63,636.94", change: "+1.24%" },
    { sym: "eth", name: "Ethereum", price: "$ 3,091.56", change: "+0.85%" },
    { sym: "sol", name: "Solana", price: "$ 145.32", change: "+2.18%" },
    { sym: "ada", name: "Cardano", price: "$ 0.452", change: "+1.12%" },
  ];

  const fiats = [
    { sym: "USD", name: "US Dollar", price: "$ 63,636.94", flagUrl: "https://hatscripts.github.io/circle-flags/flags/us.svg" },
    { sym: "EUR", name: "Euro", price: "\u20AC 2,850", flagUrl: "https://hatscripts.github.io/circle-flags/flags/eu.svg" },
    { sym: "GBP", name: "British Pound", price: "\u00A3 2,450", flagUrl: "https://hatscripts.github.io/circle-flags/flags/gb.svg" },
    { sym: "BDT", name: "Bangladeshi Taka", price: "\u09F3 114", flagUrl: "https://hatscripts.github.io/circle-flags/flags/bd.svg" },
  ];

  const iconBase = "https://cdn.jsdelivr.net/gh/atomiclabs/cryptocurrency-icons@1a63530be6e374711a8554f31b17e4cb92c25fa5/svg/color/";

  const fastFeats = [
    { icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon></svg>, text: "No Sign Up" },
    { icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>, text: "Lightning Fast" },
    { icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><circle cx="12" cy="12" r="10"></circle><circle cx="12" cy="12" r="6"></circle><circle cx="12" cy="12" r="2"></circle></svg>, text: "Highly Accurate" },
  ];

  const secureFeats = [
    { icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#EE4901" strokeWidth={2}><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path><path d="M9 12l2 2 4-4"></path></svg>, text: "No Data Stored" },
    { icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#EE4901" strokeWidth={2}><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>, text: "Bank-Level Security" },
    { icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#EE4901" strokeWidth={2}><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>, text: "Your Privacy Matters" },
  ];

  return (
    <>
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      <link href="https://fonts.googleapis.com/css2?family=Jura:wght@400;500;600;700&display=swap" rel="stylesheet" />
      <style>{styles}</style>

      <section className={"why-section " + (className || "")}>
        <motion.div
          className="why-title-area"
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: false, amount: 0.15 }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] as const }}
        >
          <h2 className="why-title">
            Why Use Our<br />
            <span className="orange-highlight">Crypto Calculator?</span>
          </h2>
          <p className="why-subtitle">
            Fast, accurate and reliable calculations for all your crypto decisions.<br />
            Built for traders, investors and everyone in between.
          </p>
        </motion.div>

        <motion.div
          className="why-grid-container"
          initial={{ opacity: 0, y: -40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: false, amount: 0.15 }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] as const, delay: 0.2 }}
        >
          {/* Card 1: Market Rates */}
          <div className="why-card span-2" style={{ border: "1px solid rgba(238, 73, 1, 0.2)", boxShadow: "0 10px 40px rgba(0,0,0,0.3)" }}>
            <div style={{ display: "flex", alignItems: "flex-start", gap: "16px", marginBottom: "24px" }}>
              <div className="card-header-icon" style={{ border: "1px solid rgba(238, 73, 1, 0.4)", background: "rgba(238, 73, 1, 0.08)", color: "#EE4901" }}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M22 6v6a1 1 0 0 1-2 0V7.414l-6.293 6.293a1 1 0 0 1-1.414 0L9 10.414l-5.293 5.293a1 1 0 0 1-1.414-1.414l6-6a1 1 0 0 1 1.414 0L13 11.586l5.586-5.586H17a1 1 0 0 1 0-2h4a1 1 0 0 1 1 1z" /></svg>
              </div>
              <div>
                <h3 className="card-title">Real-Time<br />Market Rates</h3>
                <p className="card-desc">Get live prices from 100+ trusted exchanges. Always up-to-date, accurate and reliable.</p>
              </div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "12px", flex: 1 }}>
              {coins.map((coin) => (
                <div key={coin.name} style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    <img src={iconBase + coin.sym + ".svg"} alt={coin.name} style={{ width: 20, height: 20 }} />
                    <span style={{ fontSize: 13, color: "#E3E9F1" }}>{coin.name}</span>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                    <span style={{ fontSize: 13, color: "#E3E9F1", fontWeight: 500 }}>{coin.price}</span>
                    <span style={{ fontSize: 11, color: "#EE4901", fontWeight: 600 }}>{coin.change} \u2197</span>
                  </div>
                </div>
              ))}
            </div>
            <div style={{ marginTop: "20px", width: "100%", height: 40, position: "relative" }}>
              <svg viewBox="0 0 100 30" preserveAspectRatio="none" style={{ width: "100%", height: "100%", animation: "revealChart 4s infinite cubic-bezier(0.4, 0, 0.2, 1)" }}>
                <path d="M0 25 L 10 20 L 20 22 L 30 15 L 40 18 L 50 10 L 60 12 L 70 5 L 80 15 L 90 10 L 100 20" stroke="#EE4901" strokeWidth="1" fill="none" opacity="0.6" />
              </svg>
            </div>
          </div>

          {/* Card 2: 500+ Cryptocurrencies */}
          <div className="why-card span-2" style={{ border: "1px solid rgba(238, 73, 1, 0.2)", boxShadow: "0 10px 40px rgba(0,0,0,0.3)" }}>
            <div style={{ display: "flex", alignItems: "flex-start", gap: "16px", marginBottom: "24px" }}>
              <div className="card-header-icon" style={{ border: "1px solid rgba(238, 73, 1, 0.4)", background: "rgba(238, 73, 1, 0.08)", color: "#EE4901" }}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M12 3C7.58 3 4 4.79 4 7s3.58 4 8 4 8-1.79 8-4-3.58-4-8-4zm0 6c-3.7 0-6.72-1.3-7.7-3.15C4.54 6.75 5.92 8 8 8.65V11c0 2.21 3.58 4 8 4s8-1.79 8-4V8.65c2.08-.65 3.46-1.9 3.7-2.8-.98 1.85-4 3.15-7.7 3.15zM4 13v4c0 2.21 3.58 4 8 4s8-1.79 8-4v-4c-2.3 1.34-5.32 2-8 2s-5.7-.66-8-2z" /></svg>
              </div>
              <div>
                <h3 className="card-title">500+<br />Cryptocurrencies</h3>
                <p className="card-desc">Convert Bitcoin, Ethereum, Solana and 500+ other cryptocurrencies instantly.</p>
              </div>
            </div>

            <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "8px" }}>
              <div style={{ background: "rgba(238, 73, 1, 0.05)", borderRadius: "12px", border: "1px solid rgba(255,255,255,0.05)", padding: "16px" }}>
                <div style={{ color: "#95A2B9", fontSize: 11, marginBottom: 8, textTransform: "uppercase", letterSpacing: "0.5px" }}>You Send</div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontSize: 24, color: "#FFF", fontWeight: 600 }}>1.5</span>
                  <div style={{ display: "flex", gap: "8px", alignItems: "center", background: "rgba(255,255,255,0.05)", padding: "6px 12px", borderRadius: "8px" }}>
                    <img src={iconBase + "btc.svg"} alt="BTC" style={{ width: 16, height: 16 }} />
                    <span style={{ fontSize: 13, color: "#FFF", fontWeight: 600 }}>BTC v</span>
                  </div>
                </div>
              </div>

              <div style={{ display: "flex", justifyContent: "center", margin: "-14px 0", zIndex: 2 }}>
                <div style={{ width: 32, height: 32, borderRadius: "50%", background: "rgba(238, 73, 1, 0.03)", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid rgba(238, 73, 1, 0.3)" }}>
                  <div style={{ width: 24, height: 24, borderRadius: "50%", background: "#EE4901", display: "flex", alignItems: "center", justifyContent: "center", color: "#0B0D14" }}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><polyline points="19 12 12 19 5 12"></polyline></svg>
                  </div>
                </div>
              </div>

              <div style={{ background: "rgba(238, 73, 1, 0.05)", borderRadius: "12px", border: "1px solid rgba(255,255,255,0.05)", padding: "16px" }}>
                <div style={{ color: "#95A2B9", fontSize: 11, marginBottom: 8, textTransform: "uppercase", letterSpacing: "0.5px" }}>You Get</div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontSize: 24, color: "#FFF", fontWeight: 600 }}>95,455.41</span>
                  <div style={{ display: "flex", gap: "8px", alignItems: "center", background: "rgba(255,255,255,0.05)", padding: "6px 12px", borderRadius: "8px" }}>
                    <img src={iconBase + "usdt.svg"} alt="USDT" style={{ width: 16, height: 16 }} />
                    <span style={{ fontSize: 13, color: "#FFF", fontWeight: 600 }}>USDT v</span>
                  </div>
                </div>
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "center", gap: "12px", marginTop: "20px" }}>
              {["btc", "eth", "sol", "ada"].map((sym) => (
                <div key={sym} style={{ width: 32, height: 32, borderRadius: "50%", background: "rgba(238, 73, 1, 0.05)", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid rgba(255,255,255,0.1)" }}>
                  <img src={iconBase + sym + ".svg"} alt={sym} style={{ width: 20, height: 20 }} />
                </div>
              ))}
              <div style={{ width: 32, height: 32, borderRadius: "50%", background: "rgba(238, 73, 1, 0.05)", border: "1px solid rgba(255,255,255,0.1)", display: "flex", alignItems: "center", justifyContent: "center", color: "#95A2B9", fontSize: 11, fontWeight: 600 }}>+500</div>
            </div>
          </div>

          {/* Card 3: Fiat Currencies */}
          <div className="why-card span-2" style={{ border: "1px solid rgba(238, 73, 1, 0.2)", boxShadow: "0 10px 40px rgba(0,0,0,0.3)" }}>
            <div style={{ display: "flex", alignItems: "flex-start", gap: "16px", marginBottom: "24px" }}>
              <div className="card-header-icon" style={{ border: "1px solid rgba(238, 73, 1, 0.4)", background: "rgba(238, 73, 1, 0.08)", color: "#EE4901" }}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.95-1.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z" /></svg>
              </div>
              <div>
                <h3 className="card-title">100+<br />Fiat Currencies</h3>
                <p className="card-desc">Supports USD, EUR, GBP, BDT and 100+ other worldwide currencies.</p>
              </div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "16px", flex: 1 }}>
              {fiats.map((fiat) => (
                <div key={fiat.sym} style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                    <div style={{ width: 28, height: 28, borderRadius: "50%", background: "rgba(238, 73, 1, 0.05)", display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
                      <img src={fiat.flagUrl} alt={fiat.sym} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                    </div>
                    <div style={{ display: "flex", flexDirection: "column" }}>
                      <span style={{ fontSize: 13, color: "#E3E9F1", fontWeight: 600 }}>{fiat.sym}</span>
                      <span style={{ fontSize: 11, color: "#95A2B9" }}>{fiat.name}</span>
                    </div>
                  </div>
                  <div style={{ fontSize: 13, color: "#E3E9F1", fontWeight: 500 }}>{fiat.price}</div>
                </div>
              ))}
            </div>

            <button style={{ width: "100%", padding: "12px", background: "transparent", border: "1px solid rgba(238, 73, 1, 0.3)", borderRadius: "8px", color: "#EE4901", fontSize: 12, fontWeight: 700, textTransform: "uppercase", letterSpacing: "1px", marginTop: "20px", cursor: "pointer" }}>
              + 100+ More Currencies \u2192
            </button>
          </div>

          {/* Card 4: Fast & Easy */}
          <div className="why-card span-3 card-4-container" style={{ border: "1px solid rgba(238, 73, 1, 0.2)", boxShadow: "0 10px 40px rgba(0,0,0,0.3)" }}>
            <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "20px" }}>
              <div style={{ display: "flex", alignItems: "flex-start", gap: "16px" }}>
                <div className="card-header-icon" style={{ border: "1px solid rgba(238, 73, 1, 0.4)", background: "rgba(238, 73, 1, 0.08)", color: "#EE4901" }}>
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" /></svg>
                </div>
                <div>
                  <h3 className="card-title">Fast &amp; Easy<br />To Use</h3>
                </div>
              </div>
              <p className="card-desc" style={{ marginBottom: "10px" }}>Clean, simple and intuitive interface. Get results in seconds without any hassle.</p>

              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                {fastFeats.map((feat, i) => (
                  <div key={i} style={{ display: "flex", alignItems: "center", gap: "12px", background: "rgba(238, 73, 1, 0.05)", padding: "12px 16px", borderRadius: "8px", border: "1px solid rgba(255,255,255,0.05)" }}>
                    <div style={{ color: "#EE4901" }}>{feat.icon}</div>
                    <span style={{ fontSize: 13, color: "#E3E9F1", fontWeight: 500 }}>{feat.text}</span>
                  </div>
                ))}
              </div>
            </div>

            <div style={{ flex: 1.2, background: "rgba(238, 73, 1, 0.05)", borderRadius: "12px", padding: "20px", border: "1px solid rgba(255,255,255,0.05)", display: "flex", flexDirection: "column" }}>
              <div style={{ display: "flex", gap: "12px", marginBottom: "24px", flexWrap: "wrap" }}>
                {["1H", "24H", "7D", "30D", "1Y", "ALL"].map((tf, i) => (
                  <span key={tf} style={{ fontSize: 11, color: i === 0 ? "#EE4901" : "#95A2B9", background: i === 0 ? "rgba(238, 73, 1, 0.1)" : "transparent", padding: "4px 8px", borderRadius: "4px", fontWeight: 600 }}>{tf}</span>
                ))}
              </div>
              <div style={{ fontSize: 11, color: "#95A2B9", textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: 4 }}>Total Market Cap</div>
              <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "20px" }}>
                <div style={{ fontSize: 20, color: "#FFFFFE", fontWeight: 700 }}>$ 2.45 TRILLION</div>
                <div style={{ fontSize: 11, color: "#EE4901", fontWeight: 600 }}>\u25B2 2.35% (24H)</div>
              </div>
              <div style={{ flex: 1, position: "relative", width: "100%", minHeight: 120 }}>
                <svg viewBox="0 0 100 50" preserveAspectRatio="none" style={{ width: "100%", height: "100%", position: "absolute", bottom: 0, animation: "revealChart 6s infinite cubic-bezier(0.4, 0, 0.2, 1)" }}>
                  <path d="M0 45 L 5 35 L 10 40 L 15 25 L 20 30 L 30 15 L 40 25 L 45 22 L 50 28 L 60 15 L 70 5 L 80 18 L 90 10 L 95 15 L 100 8 L 100 50 L 0 50 Z" fill="rgba(238, 73, 1, 0.15)" />
                  <path d="M0 45 L 5 35 L 10 40 L 15 25 L 20 30 L 30 15 L 40 25 L 45 22 L 50 28 L 60 15 L 70 5 L 80 18 L 90 10 L 95 15 L 100 8" stroke="#EE4901" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                  <circle cx="100" cy="8" r="2.5" fill="#EE4901" />
                </svg>
                <div style={{ position: "absolute", bottom: -5, left: 0, width: "100%", display: "flex", justifyContent: "space-between", fontSize: 9, color: "#95A2B9" }}>
                  <span>00:00</span><span>06:00</span><span>12:00</span><span>18:00</span><span>24:00</span>
                </div>
              </div>
            </div>
          </div>

          {/* Card 5: Private & Secure */}
          <div className="why-card span-3 card-5-container" style={{ border: "1px solid rgba(238, 73, 1, 0.2)", boxShadow: "0 10px 40px rgba(0,0,0,0.3)" }}>
            <div className="card-5-inner" style={{ display: "flex", gap: "20px", flex: 1 }}>
              <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "20px" }}>
                <div style={{ display: "flex", alignItems: "flex-start", gap: "16px" }}>
                  <div className="card-header-icon" style={{ border: "1px solid rgba(238, 73, 1, 0.4)", background: "rgba(238, 73, 1, 0.08)", color: "#EE4901" }}>
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm-2 16l-4-4 1.41-1.41L10 14.17l6.59-6.59L18 9l-8 8z" /></svg>
                  </div>
                  <div>
                    <h3 className="card-title">Private &amp; Secure</h3>
                  </div>
                </div>
                <p className="card-desc">No account required. Your privacy is our priority. 100% secure and safe to use.</p>
              </div>

              <div style={{ flex: 1.2, position: "relative", display: "flex", alignItems: "center", justifyContent: "center", minHeight: 180 }}>
                <svg viewBox="0 0 240 240" style={{ position: "absolute", width: "240px", maxWidth: "100%", height: "auto" }} className="spin-slow">
                  <circle cx="120" cy="120" r="80" stroke="rgba(238, 73, 1, 0.3)" strokeWidth="1" strokeDasharray="4 4" fill="none" />
                  <circle cx="120" cy="40" r="3" fill="#EE4901" />
                  <circle cx="40" cy="120" r="3" fill="#EE4901" />
                  <circle cx="200" cy="120" r="3" fill="#EE4901" />
                  <circle cx="176" cy="176" r="3" fill="#EE4901" />
                </svg>

                <div className="shield-glow" style={{ zIndex: 10, width: 80, height: 96, position: "relative", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <svg width="100%" height="100%" viewBox="0 0 24 24" fill="rgba(238, 73, 1, 0.15)" stroke="#EE4901" strokeWidth={1.5}>
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
                  </svg>
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth={2} style={{ position: "absolute" }}>
                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                    <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
                  </svg>
                </div>

                <div className="float-anim" style={{ position: "absolute", top: 10, right: 40, width: 40, height: 40, borderRadius: "50%", background: "rgba(238, 73, 1, 0.1)", border: "1px solid rgba(238,73,1,0.2)", display: "flex", alignItems: "center", justifyContent: "center", animationDelay: "0s" }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#EE4901" strokeWidth={2}><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>
                </div>
                <div className="float-anim" style={{ position: "absolute", bottom: 20, right: 30, width: 40, height: 40, borderRadius: "50%", background: "rgba(238, 73, 1, 0.1)", border: "1px solid rgba(238,73,1,0.2)", display: "flex", alignItems: "center", justifyContent: "center", animationDelay: "1.5s" }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#EE4901" strokeWidth={2}><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
                </div>
                <div className="float-anim" style={{ position: "absolute", bottom: 40, left: 20, width: 40, height: 40, borderRadius: "50%", background: "rgba(238, 73, 1, 0.1)", border: "1px solid rgba(238,73,1,0.2)", display: "flex", alignItems: "center", justifyContent: "center", animationDelay: "0.7s" }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#EE4901" strokeWidth={2}><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path><path d="M9 12l2 2 4-4"></path></svg>
                </div>
              </div>
            </div>

            <div className="card-5-footer" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "20px", paddingTop: "20px", borderTop: "1px solid rgba(255,255,255,0.05)" }}>
              {secureFeats.map((feat, i) => (
                <div key={i} style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  {feat.icon}
                  <span style={{ fontSize: 12, color: "#E3E9F1", fontWeight: 500 }}>{feat.text}</span>
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      </section>
    </>
  );
}
