import Link from "next/link";
import { ArrowRight, Mail, Users, Target, BarChart3 } from "lucide-react";

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 to-slate-800">
      {/* Header */}
      <header className="container mx-auto px-6 py-6">
        <nav className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Mail className="h-8 w-8 text-blue-500" />
            <span className="text-xl font-bold text-white">ColdReach</span>
          </div>
          <div className="flex items-center gap-4">
            <Link
              href="/login"
              className="text-slate-300 hover:text-white transition-colors"
            >
              Login
            </Link>
            <Link
              href="/register"
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors"
            >
              Get Started
            </Link>
          </div>
        </nav>
      </header>

      {/* Hero Section */}
      <main className="container mx-auto px-6 py-20">
        <div className="text-center max-w-4xl mx-auto">
          <h1 className="text-5xl md:text-6xl font-bold text-white mb-6 leading-tight">
            Connect with Indian Startup Founders
            <span className="text-blue-500"> Effortlessly</span>
          </h1>
          <p className="text-xl text-slate-300 mb-10 max-w-2xl mx-auto">
            AI-powered cold email outreach tool that matches you with relevant founders 
            based on your background and generates personalized emails that get responses.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              href="/register"
              className="inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-8 py-4 rounded-lg text-lg font-medium transition-colors"
            >
              Start Free <ArrowRight className="h-5 w-5" />
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center justify-center gap-2 bg-slate-700 hover:bg-slate-600 text-white px-8 py-4 rounded-lg text-lg font-medium transition-colors"
            >
              Sign In
            </Link>
          </div>
        </div>

        {/* Features Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mt-24">
          <FeatureCard
            icon={<Users className="h-8 w-8" />}
            title="50+ Startups"
            description="Curated database of Indian startups with verified founder information"
          />
          <FeatureCard
            icon={<Target className="h-8 w-8" />}
            title="Smart Matching"
            description="AI matches you with founders based on shared education, experience & skills"
          />
          <FeatureCard
            icon={<Mail className="h-8 w-8" />}
            title="AI Emails"
            description="Generate personalized emails that highlight genuine commonalities"
          />
          <FeatureCard
            icon={<BarChart3 className="h-8 w-8" />}
            title="Track Outreach"
            description="Monitor your outreach, track responses, and manage follow-ups"
          />
        </div>

        {/* How It Works */}
        <div className="mt-32">
          <h2 className="text-3xl font-bold text-white text-center mb-16">
            How It Works
          </h2>
          <div className="grid md:grid-cols-3 gap-8">
            <StepCard
              number="1"
              title="Create Your Profile"
              description="Upload your CV or enter your background manually. We extract education, experience, and skills."
            />
            <StepCard
              number="2"
              title="Discover Founders"
              description="Browse founders ranked by relevance. See match scores and what you have in common."
            />
            <StepCard
              number="3"
              title="Send Personalized Emails"
              description="Generate AI-powered emails, review and edit, then send with one click."
            />
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="container mx-auto px-6 py-12 border-t border-slate-700">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Mail className="h-6 w-6 text-blue-500" />
            <span className="text-lg font-semibold text-white">ColdReach</span>
          </div>
          <p className="text-slate-400 text-sm">
            Built for the Proofr Tech Internship Assignment
          </p>
        </div>
      </footer>
    </div>
  );
}

function FeatureCard({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-6 hover:border-blue-500/50 transition-colors">
      <div className="text-blue-500 mb-4">{icon}</div>
      <h3 className="text-lg font-semibold text-white mb-2">{title}</h3>
      <p className="text-slate-400 text-sm">{description}</p>
    </div>
  );
}

function StepCard({
  number,
  title,
  description,
}: {
  number: string;
  title: string;
  description: string;
}) {
  return (
    <div className="text-center">
      <div className="w-12 h-12 bg-blue-600 rounded-full flex items-center justify-center text-white text-xl font-bold mx-auto mb-4">
        {number}
      </div>
      <h3 className="text-xl font-semibold text-white mb-2">{title}</h3>
      <p className="text-slate-400">{description}</p>
    </div>
  );
}
