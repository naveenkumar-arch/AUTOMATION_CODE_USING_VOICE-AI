import { createFileRoute, Link } from "@tanstack/react-router";
import { Mic, Code2, Bot, Zap, Shield, FileCode2, Languages, Sparkles } from "lucide-react";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  component: Landing,
});

function Landing() {
  return (
    <div className="min-h-screen bg-background bg-gradient-hero">
      <header className="container mx-auto flex items-center justify-between px-6 py-5">
        <div className="flex items-center gap-3">
          <Logo size={36} />
          <span className="text-lg font-semibold tracking-tight">CodeVoice AI</span>
        </div>
        <nav className="flex items-center gap-2">
          <Link to="/login">
            <Button variant="ghost" size="sm">
              Sign in
            </Button>
          </Link>
          <Link to="/login">
            <Button size="sm" className="bg-gradient-brand shadow-glow">
              Get started
            </Button>
          </Link>
        </nav>
      </header>

      <main>
        {/* Hero */}
        <section className="container mx-auto px-6 pt-16 pb-24 text-center">
          <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-border bg-card/60 px-4 py-1.5 text-xs font-medium text-muted-foreground backdrop-blur">
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            AI-powered • Voice-first • Cybersecurity-safe
          </div>
          <h1 className="mx-auto mt-6 max-w-4xl text-5xl font-bold tracking-tight md:text-7xl">
            Code &amp; automate{" "}
            <span className="text-gradient-brand">at the speed of speech</span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground">
            Speak or type what you want to automate. CodeVoice AI generates safe, ready-to-run
            scripts in Python, JavaScript, SQL and more — instantly.
          </p>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
            <Link to="/login">
              <Button size="lg" className="bg-gradient-brand shadow-glow">
                <Mic className="mr-2 h-4 w-4" />
                Start chatting free
              </Button>
            </Link>
            <a href="#features">
              <Button size="lg" variant="outline">
                Explore features
              </Button>
            </a>
          </div>
        </section>

        {/* Features */}
        <section id="features" className="container mx-auto px-6 pb-24">
          <div className="grid gap-6 md:grid-cols-3">
            {[
              { icon: Mic, title: "Voice-to-Code", desc: "Speak commands and watch them turn into working automation scripts in seconds." },
              { icon: Bot, title: "AI Coding Assistant", desc: "Explain code, fix bugs, refactor, and learn — across Python, JS, SQL, Java." },
              { icon: Zap, title: "Automation Generator", desc: "File ops, Selenium, email, Excel, APIs, schedulers — generated and ready to run." },
              { icon: FileCode2, title: "Beautiful Code Output", desc: "Syntax-highlighted, copy-friendly markdown blocks with clear explanations." },
              { icon: Languages, title: "Multi-language", desc: "Python, JavaScript, TypeScript, SQL, Bash, Java — pick the right tool per task." },
              { icon: Shield, title: "Cybersecurity Safe", desc: "Built-in safety layer blocks malicious requests. Only ethical, useful code." },
            ].map((f) => (
              <div
                key={f.title}
                className="group rounded-2xl border border-border bg-card p-6 shadow-elegant transition hover:-translate-y-1 hover:shadow-glow"
              >
                <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-brand text-primary-foreground">
                  <f.icon className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-semibold">{f.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{f.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* CTA */}
        <section className="container mx-auto px-6 pb-24">
          <div className="overflow-hidden rounded-3xl border border-border bg-gradient-brand p-12 text-center text-primary-foreground shadow-glow">
            <Code2 className="mx-auto h-10 w-10 opacity-80" />
            <h2 className="mt-4 text-3xl font-bold md:text-4xl">
              Ready to automate the boring stuff?
            </h2>
            <p className="mx-auto mt-3 max-w-xl opacity-90">
              Join developers and students using their voice to ship scripts in seconds.
            </p>
            <Link to="/login">
              <Button size="lg" variant="secondary" className="mt-8">
                Create free account
              </Button>
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-border py-8 text-center text-sm text-muted-foreground">
        Built with CodeVoice AI · Voice + AI for safe automation
      </footer>
    </div>
  );
}
