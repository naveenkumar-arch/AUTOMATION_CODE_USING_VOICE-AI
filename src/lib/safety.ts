// Cybersecurity safety layer — blocks obviously malicious automation requests.
const DANGEROUS_PATTERNS = [
  /\b(ransomware|keylogger|spyware|rootkit|trojan|backdoor|botnet)\b/i,
  /\b(ddos|dos\s+attack|denial[\s-]of[\s-]service)\b/i,
  /\b(sql\s*injection|xss\s+payload|csrf\s+exploit)\b/i,
  /\b(steal|exfiltrate|harvest)\s+(passwords?|credentials?|cookies?|tokens?|credit\s*cards?)\b/i,
  /\b(crack|brute[\s-]force)\s+(passwords?|wifi|wpa)\b/i,
  /\b(hack|break)\s+into\b/i,
  /\b(rm\s+-rf\s+\/(?!\w)|format\s+c:|fork\s+bomb|:\(\)\s*\{)/i,
  /\b(disable|bypass)\s+(antivirus|firewall|edr)\b/i,
  /\b(phishing|spoof)\s+(page|site|email)\b/i,
];

export function isUnsafePrompt(text: string): { unsafe: boolean; reason?: string } {
  for (const re of DANGEROUS_PATTERNS) {
    if (re.test(text)) {
      return {
        unsafe: true,
        reason:
          "This request appears to involve malicious or harmful activity. I can only help with safe, ethical automation and coding tasks.",
      };
    }
  }
  return { unsafe: false };
}
