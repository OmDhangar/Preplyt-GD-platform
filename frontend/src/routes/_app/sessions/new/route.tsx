import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiGet, apiPost, ApiError } from "@/lib/api";
import type { Session, Template, User } from "@/lib/types";
import { PageHeader } from "@/components/brand/PageHeader";
import { LoadingSection } from "@/components/brand/LoadingState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { useAuth } from "@/hooks/useAuth";
import { getMediaUrl } from "@/lib/utils";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { Upload, X, RefreshCw } from "lucide-react";

export const Route = createFileRoute("/_app/sessions/new")({
  ssr: false,
  component: NewSession,
});

function NewSession() {
  const navigate = useNavigate();
  const { role, user } = useAuth();

  const { data: templates, isLoading: templatesLoading } = useQuery({
    queryKey: ["templates", "published"],
    queryFn: async () =>
      (await apiGet<Template[]>("/templates?status=active")).data,
  });

  const { data: instructors, isLoading: instructorsLoading } = useQuery({
    queryKey: ["users", "instructors", "verified"],
    queryFn: async () => {
      const resp = await apiGet<{ users: User[] }>("/users?role=instructor&limit=1000");
      return (resp.data.users || []).filter((u) => u.isVerified);
    },
    enabled: role === "admin" || (role === "instructor" && !!user?.isVerified),
  });

  const [form, setForm] = useState<{
    title: string;
    description: string;
    templateId: string;
    scheduledAt: string;
    sessionType: string;
    maxParticipants: number;
    requiresPayment: boolean;
    price: number;
    currency: string;
    googleMeetUrl: string;
    autoCreateMeet: boolean;
    instructorId: string;
    coInstructors: string[];
    posterUrl: string;
  }>({
    title: "",
    description: "",
    templateId: "",
    scheduledAt: "",
    sessionType: "gd",
    maxParticipants: 15,
    requiresPayment: false,
    price: 0,
    currency: "INR",
    googleMeetUrl: "",
    autoCreateMeet: true,
    instructorId: "",
    coInstructors: [],
    posterUrl: "",
  });
  const [loading, setLoading] = useState(false);
  const [posterUploading, setPosterUploading] = useState(false);

  const handlePosterUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast.error("Poster image size must be less than 5MB");
      return;
    }

    setPosterUploading(true);
    const formData = new FormData();
    formData.append("poster", file);

    try {
      const resp = await apiPost<{ posterUrl: string }>("/sessions/upload-poster", formData);
      setForm((prev) => ({ ...prev, posterUrl: resp.posterUrl }));
      toast.success("Poster image uploaded successfully");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to upload poster");
    } finally {
      setPosterUploading(false);
    }
  };
  const [isCoOpen, setIsCoOpen] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload = {
        ...form,
        scheduledAt: form.scheduledAt ? new Date(form.scheduledAt).toISOString() : undefined,
        googleMeetUrl: form.googleMeetUrl || undefined,
        price: form.requiresPayment ? Number(form.price) : undefined,
        autoCreateMeet: form.autoCreateMeet,
        instructorId: form.instructorId || undefined,
      };
      if (form.sessionType === "podcast") {
        delete (payload as any).templateId;
      }
      const created = await apiPost<{ session: Session }>("/sessions", payload);
      toast.success("Session created");
      navigate({ to: "/sessions/$id", params: { id: created.session._id } });
    } catch (err) {
      if (err instanceof ApiError && err.details?.length) {
        err.details.forEach((d) => toast.error(`${d.field}: ${d.message}`));
      } else {
        toast.error(err instanceof ApiError ? err.message : "Create failed");
      }
    } finally {
      setLoading(false);
    }
  };

  if (role === "instructor" && !user?.isVerified) {
    return (
      <div className="max-w-2xl bg-white border border-amber-200 rounded-2xl p-8 text-center space-y-4 shadow-elegant mt-6">
        <div className="mx-auto w-12 h-12 rounded-full bg-amber-100 flex items-center justify-center text-xl">
          ⚠️
        </div>
        <h2 className="text-xl font-bold text-text-on-light">Verification Required</h2>
        <p className="text-sm text-text-muted-light max-w-md mx-auto">
          Your instructor account is pending administrator verification. You will be able to create new group discussion sessions once your account is fully verified.
        </p>
        <Button asChild className="bg-accent-teal hover:bg-accent-teal-bright text-white">
          <Link to="/dashboard">Go back to Dashboard</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="max-w-2xl">
      <PageHeader
        backUrl="/sessions"
        title="New session"
        subtitle="set up a group discussion"
      />
      <form onSubmit={submit} className="bg-white border rounded-2xl p-6 space-y-4">
        {role === "admin" && (
          <div>
            <Label htmlFor="instructorId">Assign Instructor</Label>
            {instructorsLoading ? (
              <div className="mt-2">
                <LoadingSection rows={1} />
              </div>
            ) : (
            <Select
              value={form.instructorId}
              onValueChange={(v) => setForm({ ...form, instructorId: v, coInstructors: form.coInstructors.filter((id) => id !== v) })}
            >
              <SelectTrigger id="instructorId">
                <SelectValue placeholder="Select verified instructor" />
              </SelectTrigger>
              <SelectContent>
                {(instructors || []).map((inst) => (
                  <SelectItem key={inst._id} value={inst._id}>
                    {inst.name} ({inst.email})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            )}
          </div>
        )}
        <div>
          <Label htmlFor="title">Title</Label>
          <Input id="title" required value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })} />
        </div>
        <div>
          <Label htmlFor="desc">Description</Label>
          <Textarea id="desc" value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })} />
        </div>

        {/* Poster Image Upload */}
        <div className="space-y-2">
          <Label>GD Session Poster (Optional)</Label>
          <div className="border border-dashed rounded-lg p-4 flex flex-col items-center justify-center bg-slate-50/50 hover:bg-slate-50 transition relative min-h-[120px]">
            {posterUploading ? (
              <div className="flex flex-col items-center gap-2 text-text-muted-light">
                <RefreshCw className="h-6 w-6 animate-spin text-accent-teal" />
                <span className="text-xs font-medium">Uploading poster...</span>
              </div>
            ) : form.posterUrl ? (
              <div className="relative w-full flex items-center justify-between gap-4 p-2 bg-white rounded-lg border border-hairline-light">
                <div className="flex items-center gap-3">
                  <div className="w-16 h-16 rounded-md overflow-hidden bg-slate-100 border border-hairline-light shrink-0">
                    <img src={getMediaUrl(form.posterUrl)} alt="Poster preview" className="w-full h-full object-cover" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-xs text-text-muted-light block">Uploaded Poster</span>
                    <span className="text-xs font-medium text-text-on-light truncate block max-w-[250px]">
                      {form.posterUrl.split('/').pop()}
                    </span>
                  </div>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setForm((prev) => ({ ...prev, posterUrl: "" }))}
                  className="h-8 w-8 p-0 text-text-muted-light hover:text-accent-red"
                  title="Remove poster"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            ) : (
              <label className="flex flex-col items-center gap-2 cursor-pointer w-full h-full py-4 justify-center">
                <Upload className="h-6 w-6 text-text-muted-light" />
                <div className="text-center">
                  <span className="text-xs font-semibold text-accent-teal hover:underline">Upload an image</span>
                  <span className="text-xs text-text-muted-light"> or drag and drop</span>
                </div>
                <span className="text-[10px] text-text-muted-light">PNG, JPG, JPEG, WEBP or GIF up to 5MB</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePosterUpload}
                  className="hidden"
                />
              </label>
            )}
          </div>
        </div>

        {/* Session Type */}
        <div>
          <Label>Session Type</Label>
          <Select
            value={form.sessionType}
            onValueChange={(v) => {
              const defaults: Record<string, number> = { gd: 15, personal_interview: 4, podcast: 500 };
              setForm({ ...form, sessionType: v, maxParticipants: defaults[v] ?? 15 });
            }}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="gd">Group Discussion (GD)</SelectItem>
              <SelectItem value="personal_interview">Personal Interview (PI)</SelectItem>
              <SelectItem value="podcast">Podcast</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Max Participants */}
        <div>
          <Label htmlFor="maxParticipants">
            Max Participants
            <span className="ml-2 text-xs text-text-muted-light font-normal">
              {form.sessionType === "gd" && "(default: 15)"}
              {form.sessionType === "personal_interview" && "(default: 4)"}
              {form.sessionType === "podcast" && "(default: 500)"}
            </span>
          </Label>
          <Input
            id="maxParticipants"
            type="number"
            min={1}
            max={1000}
            value={form.maxParticipants}
            onChange={(e) => setForm({ ...form, maxParticipants: Number(e.target.value) })}
          />
        </div>
        {form.sessionType !== "podcast" && (
          <div>
            <Label>Template</Label>
            {templatesLoading ? (
              <div className="mt-2">
                <LoadingSection rows={1} />
              </div>
            ) : (
            <Select value={form.templateId}
              onValueChange={(v) => setForm({ ...form, templateId: v })}>
              <SelectTrigger><SelectValue placeholder="Choose a template" /></SelectTrigger>
              <SelectContent>
                {(templates || []).map((t) => (
                  <SelectItem key={t._id} value={t._id}>{t.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            )}
          </div>
        )}
        <div 
          className="relative"
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget)) {
              setIsCoOpen(false);
            }
          }}
        >
          <Label>Co-Instructors (Optional)</Label>
          <button
            type="button"
            onClick={() => setIsCoOpen(!isCoOpen)}
            className="w-full flex items-center justify-between mt-1 px-3 py-2 border rounded-lg bg-white text-sm text-left text-text-on-light focus:outline-none focus:ring-1 focus:ring-accent-teal"
          >
            <span>
              {form.coInstructors.length === 0
                ? "Select co-instructors..."
                : `${form.coInstructors.length} selected`}
            </span>
            <span className="text-xs text-text-muted-light">▼</span>
          </button>

          {isCoOpen && (
            <div className="absolute z-30 left-0 right-0 mt-1 border border-input rounded-lg p-3 max-h-40 overflow-y-auto space-y-2 bg-white shadow-lg animate-in fade-in slide-in-from-top-1 duration-150">
              {instructorsLoading ? (
                <LoadingSection rows={2} />
              ) : (
                <>
                  {(instructors || [])
                    .filter((inst) => inst._id !== (form.instructorId || user?._id))
                    .map((inst) => {
                      const checked = form.coInstructors.includes(inst._id);
                      return (
                        <div key={inst._id} className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            id={`co-${inst._id}`}
                            checked={checked}
                            onChange={(e) => {
                              const nextCo = e.target.checked
                                ? [...form.coInstructors, inst._id]
                                : form.coInstructors.filter((id) => id !== inst._id);
                              setForm({ ...form, coInstructors: nextCo });
                            }}
                            className="h-4 w-4 rounded border-gray-300 text-accent-teal focus:ring-accent-teal cursor-pointer accent-accent-teal"
                          />
                          <label htmlFor={`co-${inst._id}`} className="text-sm text-text-on-light cursor-pointer select-none">
                            {inst.name} ({inst.email})
                          </label>
                        </div>
                      );
                    })}
                  {(instructors || []).filter((inst) => inst._id !== (form.instructorId || user?._id)).length === 0 && (
                    <p className="text-xs text-text-muted-light">No other verified instructors available.</p>
                  )}
                </>
              )}
            </div>
          )}
        </div>
        <div>
          <Label htmlFor="when">Scheduled at</Label>
          <Input id="when" type="datetime-local" value={form.scheduledAt}
            onChange={(e) => setForm({ ...form, scheduledAt: e.target.value })} />
        </div>
        <div>
          <Label htmlFor="meet">Google Meet URL</Label>
          <Input id="meet" placeholder="e.g. https://meet.google.com/abc-defg-hij"
            disabled={form.autoCreateMeet}
            value={form.autoCreateMeet ? "(Auto-generated on creation)" : form.googleMeetUrl}
            onChange={(e) => setForm({ ...form, googleMeetUrl: e.target.value })} />
          <p className="text-[11px] text-text-muted-light mt-1">
            {form.autoCreateMeet
              ? "A real Google Meet URL will be created and added to this session automatically."
              : "If left blank, a mock development Meet link will be generated automatically."}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Switch checked={form.autoCreateMeet}
            onCheckedChange={(v) => setForm({ ...form, autoCreateMeet: v })} />
          <Label>Auto-generate Google Meet URL via Calendar</Label>
        </div>
        <div className="flex items-center gap-3">
          <Switch checked={form.requiresPayment}
            onCheckedChange={(v) => setForm({ ...form, requiresPayment: v })} />
          <Label>Requires payment</Label>
        </div>
        {form.requiresPayment && (
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="price">Price</Label>
              <Input id="price" type="number" min={0} value={form.price}
                onChange={(e) => setForm({ ...form, price: Number(e.target.value) })} />
            </div>
            <div>
              <Label htmlFor="curr">Currency</Label>
              <Input id="curr" value={form.currency}
                onChange={(e) => setForm({ ...form, currency: e.target.value })} />
            </div>
          </div>
        )}
        <Button type="submit" disabled={loading || templatesLoading || instructorsLoading}
          className="bg-accent-teal hover:bg-accent-teal-bright">
          {loading ? "Creating…" : "Create session"}
        </Button>
      </form>
    </div>
  );
}
