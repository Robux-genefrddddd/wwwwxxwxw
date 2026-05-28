import { useState, useEffect } from "react";
import { ChevronDown, ChevronUp, Plus, Trash2, Edit2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

interface Gift {
  id: string;
  name: string;
  description: string;
  category: string;
}

interface AdminUser {
  id: string;
  discordId: string;
  username: string;
  role: "owner" | "admin";
  addedAt: string;
}

interface Config {
  gifts: Gift[];
  admins: AdminUser[];
}

export default function Admin() {
  const [token, setToken] = useState<string | null>(localStorage.getItem("token"));
  const [config, setConfig] = useState<Config | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const { toast } = useToast();

  const [expandedSection, setExpandedSection] = useState<string | null>("gifts");
  const [editingGift, setEditingGift] = useState<Gift | null>(null);
  const [newGiftForm, setNewGiftForm] = useState({ name: "", description: "", category: "" });
  const [newAdminForm, setNewAdminForm] = useState({ discordId: "", username: "" });

  useEffect(() => {
    if (!token) {
      window.location.href = "/";
      return;
    }

    const fetchConfig = async () => {
      try {
        const res = await fetch("/api/admin/config", {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (!res.ok) {
          throw new Error("Not authorized");
        }

        const data: Config = await res.json();
        setConfig(data);
      } catch (err) {
        setError("Accès refusé - Vous n'êtes pas admin");
        setTimeout(() => {
          window.location.href = "/";
        }, 2000);
      } finally {
        setLoading(false);
      }
    };

    fetchConfig();
  }, [token]);

  const handleDeleteGift = async (id: string) => {
    if (!confirm("Êtes-vous sûr ?")) return;

    try {
      const res = await fetch("/api/admin/gift/" + id, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({ id }),
      });

      if (res.ok) {
        setConfig((prev) =>
          prev ? { ...prev, gifts: prev.gifts.filter((g) => g.id !== id) } : null
        );
        toast({
          title: "Cadeau supprimé",
          description: "Le cadeau a été supprimé avec succès",
        });
      }
    } catch (err) {
      toast({
        title: "Erreur",
        description: "Impossible de supprimer le cadeau",
        variant: "destructive",
      });
    }
  };

  const handleAddGift = async () => {
    if (!newGiftForm.name || !newGiftForm.category) {
      toast({
        title: "Erreur",
        description: "Remplissez les champs obligatoires",
        variant: "destructive",
      });
      return;
    }

    try {
      const res = await fetch("/api/admin/gift", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(newGiftForm),
      });

      if (res.ok) {
        const gift = await res.json();
        setConfig((prev) => (prev ? { ...prev, gifts: [...prev.gifts, gift.gift] } : null));
        setNewGiftForm({ name: "", description: "", category: "" });
        toast({
          title: "Cadeau ajouté",
          description: "Nouveau cadeau créé avec succès",
        });
      }
    } catch (err) {
      toast({
        title: "Erreur",
        description: "Impossible d'ajouter le cadeau",
        variant: "destructive",
      });
    }
  };

  const handleUpdateGift = async () => {
    if (!editingGift) return;

    try {
      const res = await fetch("/api/admin/gift/" + editingGift.id, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(editingGift),
      });

      if (res.ok) {
        setConfig((prev) =>
          prev
            ? {
                ...prev,
                gifts: prev.gifts.map((g) => (g.id === editingGift.id ? editingGift : g)),
              }
            : null
        );
        setEditingGift(null);
        toast({
          title: "Cadeau modifié",
          description: "Les modifications ont été sauvegardées",
        });
      }
    } catch (err) {
      toast({
        title: "Erreur",
        description: "Impossible de modifier le cadeau",
        variant: "destructive",
      });
    }
  };

  const handleAddAdmin = async () => {
    if (!newAdminForm.discordId || !newAdminForm.username) {
      toast({
        title: "Erreur",
        description: "Remplissez tous les champs",
        variant: "destructive",
      });
      return;
    }

    const isOwner = config?.admins.find((a) => a.discordId === token?.replace(/^temp_/, ""));
    if (isOwner?.role !== "owner") {
      toast({
        title: "Erreur",
        description: "Seul le propriétaire peut ajouter des admins",
        variant: "destructive",
      });
      return;
    }

    try {
      const res = await fetch("/api/admin/admin", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(newAdminForm),
      });

      if (res.ok) {
        const admin = await res.json();
        setConfig((prev) => (prev ? { ...prev, admins: [...prev.admins, admin.admin] } : null));
        setNewAdminForm({ discordId: "", username: "" });
        toast({
          title: "Admin ajouté",
          description: "Nouvel admin créé avec succès",
        });
      }
    } catch (err) {
      toast({
        title: "Erreur",
        description: "Impossible d'ajouter l'admin",
        variant: "destructive",
      });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background text-foreground flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="w-12 h-12 rounded-full border-2 border-primary border-t-transparent animate-spin mx-auto"></div>
          <p>Chargement du dashboard...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-background text-foreground flex items-center justify-center">
        <div className="text-center space-y-4">
          <p className="text-red-500 font-semibold">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="max-w-5xl mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2">Admin Dashboard</h1>
          <p className="text-muted-foreground">Gérez les cadeaux, questions et administrateurs</p>
        </div>

        {/* Gifts Section */}
        <div className="border border-border rounded-lg mb-6 overflow-hidden">
          <button
            onClick={() => setExpandedSection(expandedSection === "gifts" ? null : "gifts")}
            className="w-full flex items-center justify-between px-4 py-3 bg-black text-white border-b border-border hover:bg-gray-900 transition-colors"
          >
            <h2 className="text-lg font-semibold">Cadeaux</h2>
            {expandedSection === "gifts" ? <ChevronUp /> : <ChevronDown />}
          </button>

          {expandedSection === "gifts" && (
            <div className="p-6 space-y-6">
              {/* Add New Gift */}
              <div className="bg-secondary/50 border border-border rounded-lg p-4 space-y-3">
                <h3 className="font-semibold">Ajouter un nouveau cadeau</h3>
                <input
                  type="text"
                  placeholder="Nom du cadeau"
                  value={newGiftForm.name}
                  onChange={(e) => setNewGiftForm({ ...newGiftForm, name: e.target.value })}
                  className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                />
                <input
                  type="text"
                  placeholder="Catégorie"
                  value={newGiftForm.category}
                  onChange={(e) => setNewGiftForm({ ...newGiftForm, category: e.target.value })}
                  className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                />
                <textarea
                  placeholder="Description"
                  value={newGiftForm.description}
                  onChange={(e) => setNewGiftForm({ ...newGiftForm, description: e.target.value })}
                  className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary resize-none"
                  rows={2}
                />
                <button
                  onClick={handleAddGift}
                  className="w-full bg-primary text-primary-foreground px-4 py-2 rounded-lg font-semibold hover:opacity-90 transition-all flex items-center justify-center gap-2"
                >
                  <Plus className="w-4 h-4" />
                  Ajouter
                </button>
              </div>

              {/* Edit Gift */}
              {editingGift && (
                <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold">Modifier le cadeau</h3>
                    <button onClick={() => setEditingGift(null)} className="text-muted-foreground hover:text-foreground">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <input
                    type="text"
                    value={editingGift.name}
                    onChange={(e) => setEditingGift({ ...editingGift, name: e.target.value })}
                    className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                  <input
                    type="text"
                    value={editingGift.category}
                    onChange={(e) => setEditingGift({ ...editingGift, category: e.target.value })}
                    className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                  <textarea
                    value={editingGift.description}
                    onChange={(e) => setEditingGift({ ...editingGift, description: e.target.value })}
                    className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary resize-none"
                    rows={2}
                  />
                  <button
                    onClick={handleUpdateGift}
                    className="w-full bg-blue-600 text-white px-4 py-2 rounded-lg font-semibold hover:bg-blue-700 transition-all"
                  >
                    Sauvegarder
                  </button>
                </div>
              )}

              {/* Gifts List */}
              <div className="space-y-3">
                {config?.gifts.map((gift) => (
                  <div key={gift.id} className="border border-border rounded-lg p-4 bg-secondary/30">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <h4 className="font-semibold">{gift.name}</h4>
                        <p className="text-xs text-muted-foreground">{gift.category}</p>
                        <p className="text-sm mt-1">{gift.description}</p>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => setEditingGift(gift)}
                          className="p-2 hover:bg-background rounded-lg transition-colors"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteGift(gift.id)}
                          className="p-2 hover:bg-red-500/20 text-red-500 rounded-lg transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Admins Section */}
        <div className="border border-border rounded-lg overflow-hidden">
          <button
            onClick={() => setExpandedSection(expandedSection === "admins" ? null : "admins")}
            className="w-full flex items-center justify-between px-4 py-3 bg-black text-white border-b border-border hover:bg-gray-900 transition-colors"
          >
            <h2 className="text-lg font-semibold">Administrateurs</h2>
            {expandedSection === "admins" ? <ChevronUp /> : <ChevronDown />}
          </button>

          {expandedSection === "admins" && (
            <div className="p-6 space-y-6">
              {/* Add New Admin */}
              <div className="bg-secondary/50 border border-border rounded-lg p-4 space-y-3">
                <h3 className="font-semibold">Ajouter un administrateur</h3>
                <input
                  type="text"
                  placeholder="Discord ID"
                  value={newAdminForm.discordId}
                  onChange={(e) => setNewAdminForm({ ...newAdminForm, discordId: e.target.value })}
                  className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                />
                <input
                  type="text"
                  placeholder="Nom d'utilisateur"
                  value={newAdminForm.username}
                  onChange={(e) => setNewAdminForm({ ...newAdminForm, username: e.target.value })}
                  className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                />
                <button
                  onClick={handleAddAdmin}
                  className="w-full bg-primary text-primary-foreground px-4 py-2 rounded-lg font-semibold hover:opacity-90 transition-all flex items-center justify-center gap-2"
                >
                  <Plus className="w-4 h-4" />
                  Ajouter
                </button>
              </div>

              {/* Admins List */}
              <div className="space-y-3">
                {config?.admins.map((admin) => (
                  <div key={admin.id} className="border border-border rounded-lg p-4 bg-secondary/30 flex items-center justify-between">
                    <div>
                      <h4 className="font-semibold">{admin.username}</h4>
                      <p className="text-xs text-muted-foreground">{admin.discordId}</p>
                      <span className={cn(
                        "text-xs mt-2 inline-block px-2 py-1 rounded",
                        admin.role === "owner" 
                          ? "bg-yellow-500/20 text-yellow-500" 
                          : "bg-blue-500/20 text-blue-500"
                      )}>
                        {admin.role === "owner" ? "Propriétaire" : "Administrateur"}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
