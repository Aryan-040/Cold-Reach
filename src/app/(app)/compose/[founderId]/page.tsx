'use client';

import React, { useState, useMemo, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Card, Button, Skeleton } from '@/components/ui';
import { useFounderDetail, type Commonality } from '@/hooks/useFounders';
import { useUser } from '@/hooks/useUser';
import { useDraftAutoSave } from '@/hooks';
import { calculateMatchScore, type UserProfile as MatchUserProfile, type FounderProfile } from '@/lib/services/matching';
import {
  GenerateEmailButton,
  RegenerateEmailButton,
  EmailEditor,
  SendEmailButton,
  DuplicateWarning,
  type GeneratedEmail,
  type DuplicateWarningData,
  type SendEmailResult,
} from '@/components/email';
import { useToast } from '@/components/ui/Toast';

interface FounderContextProps {
  founder: NonNullable<ReturnType<typeof useFounderDetail>['data']>;
  matchScore: number;
  commonalities: Commonality[];
}

interface EmailComposerSectionProps {
  founderId: string;
  founderName: string;
  founderEmail: string | null;
}

const StarIcon = () => (<svg className="w-5 h-5 text-yellow-500" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" /></svg>);
const ChevronLeftIcon = () => (<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>);
const LocationIcon = () => (<svg className="w-5 h-5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>);
const AcademicCapIcon = () => (<svg className="w-5 h-5 text-primary-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 14l9-5-9-5-9 5 9 5zm0 0l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14zm-4 6v-7.5l4-2.222" /></svg>);
const BriefcaseIcon = () => (<svg className="w-5 h-5 text-primary-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>);
const TagIcon = () => (<svg className="w-5 h-5 text-primary-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" /></svg>);
const BuildingIcon = () => (<svg className="w-5 h-5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>);
const LinkedInIcon = () => (<svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" /></svg>);
const UserIcon = () => (<svg className="w-8 h-8 text-slate-400" fill="currentColor" viewBox="0 0 24 24"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" /></svg>);

function getScoreBadgeClass(score: number): string {
  if (score >= 70) return 'bg-green-100 text-green-700 border-green-200';
  if (score >= 40) return 'bg-yellow-100 text-yellow-700 border-yellow-200';
  return 'bg-slate-100 text-slate-700 border-slate-200';
}

function getStageBadgeClass(stage: string): string {
  const stageColors: Record<string, string> = { 'seed': 'bg-orange-50 text-orange-700', 'series-a': 'bg-blue-50 text-blue-700', 'series-b': 'bg-purple-50 text-purple-700', 'series-c': 'bg-green-50 text-green-700', 'growth': 'bg-slate-100 text-slate-700', 'ipo': 'bg-slate-200 text-slate-800' };
  return stageColors[stage.toLowerCase()] || 'bg-slate-100 text-slate-600';
}

function CommonalityIcon({ type }: { type: Commonality['type'] }) {
  const iconConfig: Record<Commonality['type'], { icon: React.ReactNode; color: string }> = {
    education: { icon: <AcademicCapIcon />, color: 'bg-blue-100 text-blue-600' },
    employer: { icon: <BriefcaseIcon />, color: 'bg-purple-100 text-purple-600' },
    industry: { icon: <BuildingIcon />, color: 'bg-green-100 text-green-600' },
    skill: { icon: <TagIcon />, color: 'bg-orange-100 text-orange-600' },
    location: { icon: <LocationIcon />, color: 'bg-teal-100 text-teal-600' },
  };
  const config = iconConfig[type];
  return <div className={`w-8 h-8 rounded-full flex items-center justify-center ${config.color}`}>{config.icon}</div>;
}

function FounderAvatar({ name, size = 'lg' }: { name: string; size?: 'md' | 'lg' }) {
  const initials = name.split(' ').map((part) => part.charAt(0).toUpperCase()).slice(0, 2).join('');
  const sizeClasses = { md: 'w-16 h-16 text-lg', lg: 'w-20 h-20 text-xl' };
  return <div className={`flex-shrink-0 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 font-semibold ${sizeClasses[size]}`}>{initials || <UserIcon />}</div>;
}

function MatchBadge({ score }: { score: number }) {
  return <div className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-sm font-semibold border ${getScoreBadgeClass(score)}`}><StarIcon /><span>{score}% Match</span></div>;
}

function CommonalitiesList({ commonalities }: { commonalities: Commonality[] }) {
  if (commonalities.length === 0) return <div className="mt-6 p-4 bg-slate-50 rounded-lg"><p className="text-sm text-slate-500 italic">No specific commonalities found.</p></div>;
  const totalPoints = commonalities.reduce((sum, c) => sum + c.points, 0);
  return (
    <div className="mt-6">
      <div className="flex items-center justify-between mb-3"><h3 className="text-sm font-semibold text-slate-700 uppercase tracking-wide">Why This Match</h3><span className="text-sm font-medium text-primary-600">{totalPoints} points total</span></div>
      <div className="space-y-3">{commonalities.map((c, i) => (<div key={i} className="flex items-start gap-3 p-3 bg-slate-50 rounded-lg"><CommonalityIcon type={c.type} /><div className="flex-1 min-w-0"><p className="text-sm text-slate-700">{c.description}</p></div><span className="flex-shrink-0 px-2 py-0.5 bg-primary-100 text-primary-700 text-xs font-semibold rounded">+{c.points}</span></div>))}</div>
    </div>
  );
}

function FounderContextCard({ founder, matchScore, commonalities }: FounderContextProps) {
  return (
    <Card variant="default" className="mb-6"><Card.Body className="p-6">
      <div className="flex items-start gap-4">
        <FounderAvatar name={founder.name} />
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h1 className="text-xl font-semibold text-slate-900">{founder.name}</h1>
              <p className="text-slate-600 mt-1">{founder.role} at {founder.startup.name}</p>
              <div className="flex items-center gap-2 mt-2 text-sm text-slate-500">
                <span>{founder.startup.industry}</span><span>•</span>
                <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium capitalize ${getStageBadgeClass(founder.startup.stage)}`}>{founder.startup.stage.replace('-', ' ')}</span>
                <span>•</span><span className="flex items-center gap-1"><LocationIcon />{founder.startup.location}</span>
              </div>
            </div>
            <MatchBadge score={matchScore} />
          </div>
          {founder.linkedinUrl && (<a href={founder.linkedinUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 mt-3 text-sm text-blue-600 hover:text-blue-700"><LinkedInIcon /><span>View LinkedIn Profile</span></a>)}
        </div>
      </div>
      <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
        {founder.education?.length > 0 && (<div><h3 className="text-sm font-semibold text-slate-700 uppercase tracking-wide mb-3 flex items-center gap-2"><AcademicCapIcon />Education</h3><div className="space-y-2">{founder.education.map((edu, i) => (<div key={i} className="pl-4 border-l-2 border-slate-200"><p className="font-medium text-slate-800 text-sm">{edu.institution}</p><p className="text-xs text-slate-500">{edu.degree}{edu.year && ` • ${edu.year}`}</p></div>))}</div></div>)}
        {founder.experience?.length > 0 && (<div><h3 className="text-sm font-semibold text-slate-700 uppercase tracking-wide mb-3 flex items-center gap-2"><BriefcaseIcon />Experience</h3><div className="space-y-2">{founder.experience.map((exp, i) => (<div key={i} className="pl-4 border-l-2 border-slate-200"><p className="font-medium text-slate-800 text-sm">{exp.role}</p><p className="text-xs text-slate-500">{exp.company}{exp.duration && ` • ${exp.duration}`}</p></div>))}</div></div>)}
      </div>
      {founder.skills?.length > 0 && (<div className="mt-6"><h3 className="text-sm font-semibold text-slate-700 uppercase tracking-wide mb-3 flex items-center gap-2"><TagIcon />Skills</h3><div className="flex flex-wrap gap-2">{founder.skills.map((s, i) => (<span key={i} className="px-2.5 py-1 bg-slate-100 text-slate-700 text-xs rounded-full">{s}</span>))}</div></div>)}
      <CommonalitiesList commonalities={commonalities} />
    </Card.Body></Card>
  );
}

function EmailComposerSection({ founderId, founderName, founderEmail }: EmailComposerSectionProps) {
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [hasGenerated, setHasGenerated] = useState(false);
  const [outreachId, setOutreachId] = useState<string | undefined>(undefined);
  const [duplicateWarning, setDuplicateWarning] = useState<DuplicateWarningData | null>(null);
  const { success: showSuccess } = useToast();
  const router = useRouter();

  const autoSave = useDraftAutoSave({ founderId, subject, body }, outreachId, { enabled: hasGenerated && (subject.length > 0 || body.length > 0), onDraftCreated: (id) => setOutreachId(id) });

  const handleGenerated = useCallback((email: GeneratedEmail) => { setSubject(email.subject); setBody(email.body); setHasGenerated(true); }, []);
  const handleSent = useCallback((result: SendEmailResult) => { showSuccess('Email Sent!', `Successfully sent to ${result.sentTo}`); router.push('/dashboard'); }, [showSuccess, router]);
  const handleDuplicateWarning = useCallback((warning: DuplicateWarningData) => { setDuplicateWarning(warning); }, []);

  return (
    <Card variant="default"><Card.Body className="p-6">
      {duplicateWarning && (<div className="mb-4"><DuplicateWarning founderName={founderName} lastSentAt={new Date(duplicateWarning.lastSentAt)} daysRemaining={duplicateWarning.daysRemaining} previousOutreachId={duplicateWarning.previousOutreachId} onProceedAnyway={() => setDuplicateWarning(null)} onDismiss={() => setDuplicateWarning(null)} /></div>)}
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-lg font-semibold text-slate-900">Compose Email</h2>
        <div className="flex items-center gap-2">
          {hasGenerated && (<RegenerateEmailButton founderId={founderId} currentSubject={subject} currentBody={body} onRegenerated={handleGenerated} />)}
          <GenerateEmailButton founderId={founderId} onGenerated={handleGenerated} disabled={false} />
        </div>
      </div>
      <EmailEditor subject={subject} body={body} onSubjectChange={setSubject} onBodyChange={setBody} disabled={!hasGenerated} placeholder={hasGenerated ? 'Edit your email...' : "Click 'Generate Email' to create a personalized email..."} autoSaveStatus={hasGenerated ? { isSaving: autoSave.isSaving, lastSaved: autoSave.lastSaved, hasUnsavedChanges: autoSave.hasUnsavedChanges } : undefined} />
      <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 mt-4">
        <Button variant="outline" onClick={() => autoSave.saveNow()} disabled={!hasGenerated || autoSave.isSaving}>{autoSave.isSaving ? 'Saving...' : 'Save Draft'}</Button>
        <SendEmailButton outreachId={outreachId} founderId={founderId} founderEmail={founderEmail} subject={subject} body={body} onSent={handleSent} onDuplicateWarning={handleDuplicateWarning} disabled={!hasGenerated || !subject || !body} />
      </div>
    </Card.Body></Card>
  );
}

function ComposePageSkeleton() {
  return (<div className="max-w-4xl mx-auto p-6"><div className="mb-6"><Skeleton variant="rect" width="w-32" height="h-8" /></div><Card variant="default" className="mb-6"><Card.Body className="p-6"><div className="flex items-start gap-4"><Skeleton variant="circle" width="w-20" height="h-20" /><div className="flex-1"><Skeleton variant="text" width="w-48" height="h-6" className="mb-2" /><Skeleton variant="text" width="w-64" height="h-5" className="mb-2" /><Skeleton variant="text" width="w-80" height="h-4" /></div><Skeleton variant="rect" width="w-28" height="h-8" /></div></Card.Body></Card><Card variant="default"><Card.Body className="p-6"><div className="flex justify-between mb-6"><Skeleton variant="text" width="w-36" height="h-6" /><Skeleton variant="rect" width="w-32" height="h-10" /></div><Skeleton variant="rect" width="w-full" height="h-64" /></Card.Body></Card></div>);
}

function ErrorState({ message, onBack }: { message: string; onBack: () => void }) {
  return (<div className="max-w-4xl mx-auto p-6"><div className="text-center py-16"><h2 className="text-xl font-semibold text-slate-900 mb-2">Unable to Load Founder</h2><p className="text-slate-600 mb-6">{message}</p><div className="flex justify-center gap-3"><Button variant="outline" onClick={onBack}>Go Back</Button><Button variant="primary" onClick={() => window.location.reload()}>Try Again</Button></div></div></div>);
}

function NotFoundState() {
  const router = useRouter();
  return (<div className="max-w-4xl mx-auto p-6"><div className="text-center py-16"><h2 className="text-xl font-semibold text-slate-900 mb-2">Founder Not Found</h2><p className="text-slate-600 mb-6">The founder you&apos;re looking for doesn&apos;t exist.</p><Button variant="primary" onClick={() => router.push('/founders')}>Browse Founders</Button></div></div>);
}

export default function ComposeFounderPage() {
  const params = useParams();
  const router = useRouter();
  const founderId = params.founderId as string;
  const { data: founder, isLoading: founderLoading, error: founderError } = useFounderDetail(founderId);
  const { data: user, isLoading: userLoading } = useUser();

  const matchResult = useMemo(() => {
    if (!founder || !user) return null;
    const userProfile: MatchUserProfile = { id: user.id, name: user.name || '', education: user.education.map(e => ({ institution: e.institution, degree: e.degree, year: e.year || undefined })), experience: user.experience.map(e => ({ company: e.company, role: e.role, industry: e.industry || undefined })), skills: user.skills.map(s => s.name), location: undefined };
    const founderProfile: FounderProfile = { id: founder.id, name: founder.name, startupName: founder.startup.name, startupIndustry: founder.startup.industry, startupLocation: founder.startup.location, education: founder.education.map(e => ({ institution: e.institution, degree: e.degree, year: e.year || undefined })), experience: founder.experience.map(e => ({ company: e.company, role: e.role })), skills: founder.skills };
    return calculateMatchScore(userProfile, founderProfile);
  }, [founder, user]);

  if (founderLoading || userLoading) return <ComposePageSkeleton />;
  if (founderError) return <ErrorState message={founderError instanceof Error ? founderError.message : 'An error occurred'} onBack={() => router.back()} />;
  if (!founder) return <NotFoundState />;

  const matchScore = matchResult?.score ?? founder.matchScore ?? 0;
  const commonalities = matchResult?.commonalities ?? founder.commonalities ?? [];

  return (
    <div className="max-w-4xl mx-auto p-6">
      <Link href="/founders" className="inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-slate-900 mb-6"><ChevronLeftIcon /><span>Back to Founders</span></Link>
      <FounderContextCard founder={founder} matchScore={matchScore} commonalities={commonalities} />
      <EmailComposerSection founderId={founderId} founderName={founder.name} founderEmail={founder.email} />
    </div>
  );
}
