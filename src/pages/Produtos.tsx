import { useEffect, useState, useCallback } from "react";
import { Plus, X, ImagePlus, Droplets, Pencil } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { supabase } from "@/lib/supabase";
import { fetchContainerTypes } from "@/lib/stock";
import { uploadPublicFile, fileExtension } from "@/lib/storage";
import type { Product, ContainerType } from "@/types/database";

export default function Produtos() {
  const [open, setOpen] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [containerTypes, setContainerTypes] = useState<ContainerType[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Product | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const [{ data: prods }, cts] = await Promise.all([
      supabase.from("products").select("*").eq("active", true).order("name"),
      fetchContainerTypes(),
    ]);
    const list = (prods as Product[]) ?? [];
    // Preço atual de cada produto (vigência sem valid_to).
    const { data: prices } = await supabase
      .from("product_prices")
      .select("product_id, price, valid_to")
      .is("valid_to", null);
    const priceMap = new Map((prices ?? []).map((p) => [p.product_id, Number(p.price)]));
    setProducts(list.map((p) => ({ ...p, current_price: priceMap.get(p.id) })));
    setContainerTypes(cts);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div>
          <h2 className="text-[15px] font-display font-semibold text-navy-dark">Cadastro de produtos</h2>
          <p className="text-xs text-slate-500 mt-0.5">Configure as características de cada tipo de água vendida e controlada.</p>
        </div>
        <button className="btn-primary self-start" onClick={() => setOpen(true)}>
          <Plus size={16} /> Novo produto
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {products.map((p) => (
          <Card key={p.id} className="p-0 overflow-hidden">
            <div className="h-32 bg-navy-light overflow-hidden flex items-center justify-center relative">
              {p.photo_url ? (
                <img src={p.photo_url} alt={p.name} className="h-full w-full object-cover" loading="lazy" />
              ) : (
                <Droplets size={28} className="text-navy/30" />
              )}
              <button
                onClick={() => setEditing(p)}
                className="absolute top-2 right-2 h-7 w-7 rounded-full bg-white/90 flex items-center justify-center text-navy hover:bg-white shadow-sm"
                aria-label="Editar produto"
              >
                <Pencil size={13} />
              </button>
            </div>
            <div className="p-4">
              <div className="font-semibold text-[13.5px] text-ink">{p.name}</div>
              <div className="text-[11.5px] text-slate-500 mt-1">
                {p.volume_l ? `${p.volume_l} L · ` : ""}
                {p.unit}
                {p.requires_container ? " · exige casco" : ""}
              </div>
              <div className="font-display font-bold text-brand-greenDark text-[15px] mt-2.5">
                {p.current_price != null ? `R$ ${p.current_price.toFixed(2)}` : "Sem preço vigente"}
              </div>
            </div>
          </Card>
        ))}
        {products.length === 0 && !loading && (
          <p className="text-sm text-slate-400 sm:col-span-2 xl:col-span-3">Nenhum produto cadastrado ainda.</p>
        )}
        <button
          onClick={() => setOpen(true)}
          className="rounded-xl2 border-2 border-dashed border-slate-200 flex flex-col items-center justify-center gap-2 text-slate-400 hover:border-navy/30 hover:text-navy transition-colors min-h-[120px]"
        >
          <Plus size={20} />
          <span className="text-[12.5px] font-medium">Adicionar produto</span>
        </button>
      </div>

      {open && (
        <NewProductModal
          containerTypes={containerTypes}
          error={error}
          setError={setError}
          onClose={() => setOpen(false)}
          onSaved={() => {
            setOpen(false);
            load();
          }}
        />
      )}

      {editing && (
        <EditProductModal
          product={editing}
          containerTypes={containerTypes}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            load();
          }}
        />
      )}
    </div>
  );
}

function NewProductModal({
  containerTypes,
  error,
  setError,
  onClose,
  onSaved,
}: {
  containerTypes: ContainerType[];
  error: string | null;
  setError: (e: string | null) => void;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState("");
  const [unit, setUnit] = useState("un");
  const [volume, setVolume] = useState("");
  const [requiresContainer, setRequiresContainer] = useState(false);
  const [containerTypeId, setContainerTypeId] = useState("");
  const [containerDepositPrice, setContainerDepositPrice] = useState("");
  const [price, setPrice] = useState("");
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function handlePhotoChange(file: File | null) {
    setPhotoFile(file);
    setPhotoPreview(file ? URL.createObjectURL(file) : null);
  }

  async function handleSubmit() {
    if (!name || !price) return;
    setSubmitting(true);
    setError(null);

    let photoUrl: string | null = null;
    if (photoFile) {
      try {
        const path = `${crypto.randomUUID()}.${fileExtension(photoFile)}`;
        photoUrl = await uploadPublicFile("products", path, photoFile);
      } catch (e) {
        setError(`Falha ao enviar a foto: ${(e as Error).message}`);
        setSubmitting(false);
        return;
      }
    }

    const { data: product, error: insertError } = await supabase
      .from("products")
      .insert({
        name,
        unit,
        volume_l: volume ? Number(volume) : null,
        requires_container: requiresContainer,
        container_type_id: requiresContainer && containerTypeId ? containerTypeId : null,
        container_deposit_price: requiresContainer && containerDepositPrice ? Number(containerDepositPrice) : null,
        photo_url: photoUrl,
      })
      .select()
      .single();

    if (insertError || !product) {
      setError(insertError?.message ?? "Não foi possível salvar o produto.");
      setSubmitting(false);
      return;
    }

    const { error: priceError } = await supabase.from("product_prices").insert({
      product_id: product.id,
      price: Number(price),
    });
    if (priceError) {
      setError(priceError.message);
      setSubmitting(false);
      return;
    }

    setSubmitting(false);
    onSaved();
  }

  return (
    <div className="fixed inset-0 z-50 bg-navy-dark/50 flex items-center justify-center p-5" onClick={onClose}>
      <div className="bg-white rounded-2xl max-w-lg w-full max-h-[88vh] overflow-y-auto p-5 sm:p-7" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between mb-1">
          <h3 className="font-display font-semibold text-navy-dark text-[15px]">Novo produto</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <X size={18} />
          </button>
        </div>
        <p className="text-xs text-slate-500 mb-5">Cadastre o produto e o preço de venda vigente.</p>

        <div className="mb-4">
          <label className="label">Foto do produto</label>
          <label className="border-2 border-dashed border-slate-200 rounded-xl h-32 flex flex-col items-center justify-center gap-2 text-slate-400 text-xs cursor-pointer hover:border-navy/30 overflow-hidden">
            {photoPreview ? (
              <img src={photoPreview} alt="Pré-visualização" className="h-full w-full object-cover" />
            ) : (
              <>
                <ImagePlus size={22} />
                Clique para enviar uma foto
              </>
            )}
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => handlePhotoChange(e.target.files?.[0] ?? null)}
            />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-4">
          <div className="sm:col-span-2">
            <label className="label">Nome do produto</label>
            <input className="input" placeholder="Ex.: Garrafão 20L Retornável" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div>
            <label className="label">Unidade</label>
            <input className="input" value={unit} onChange={(e) => setUnit(e.target.value)} />
          </div>
          <div>
            <label className="label">Volume (L)</label>
            <input className="input" type="number" value={volume} onChange={(e) => setVolume(e.target.value)} />
          </div>
          <div>
            <label className="label">Preço de venda (R$)</label>
            <input className="input" type="number" value={price} onChange={(e) => setPrice(e.target.value)} />
          </div>
          <div>
            <label className="label">Exige casco?</label>
            <select
              className="input"
              value={requiresContainer ? "sim" : "nao"}
              onChange={(e) => setRequiresContainer(e.target.value === "sim")}
            >
              <option value="nao">Não</option>
              <option value="sim">Sim</option>
            </select>
          </div>
          {requiresContainer && (
            <>
              <div>
                <label className="label">Tipo de casco</label>
                <select className="input" value={containerTypeId} onChange={(e) => setContainerTypeId(e.target.value)}>
                  <option value="">Selecione…</option>
                  {containerTypes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Valor do casco (R$)</label>
                <input
                  className="input"
                  type="number"
                  placeholder="Cobrado se não for devolvido"
                  value={containerDepositPrice}
                  onChange={(e) => setContainerDepositPrice(e.target.value)}
                />
              </div>
            </>
          )}
        </div>

        {error && <p className="text-xs text-red-600 mt-3">{error}</p>}

        <button className="btn-primary w-full mt-6" disabled={submitting || !name || !price} onClick={handleSubmit}>
          {submitting ? "Salvando…" : "Salvar produto"}
        </button>
      </div>
    </div>
  );
}

function EditProductModal({
  product,
  containerTypes,
  onClose,
  onSaved,
}: {
  product: Product;
  containerTypes: ContainerType[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState(product.name);
  const [unit, setUnit] = useState(product.unit);
  const [volume, setVolume] = useState(product.volume_l != null ? String(product.volume_l) : "");
  const [requiresContainer, setRequiresContainer] = useState(product.requires_container);
  const [containerTypeId, setContainerTypeId] = useState(product.container_type_id ?? "");
  const [containerDepositPrice, setContainerDepositPrice] = useState(
    product.container_deposit_price != null ? String(product.container_deposit_price) : ""
  );
  const [price, setPrice] = useState(product.current_price != null ? String(product.current_price) : "");
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handlePhotoChange(file: File | null) {
    setPhotoFile(file);
    setPhotoPreview(file ? URL.createObjectURL(file) : null);
  }

  async function handleSubmit() {
    if (!name) return;
    setSubmitting(true);
    setError(null);

    let photoUrl: string | undefined;
    if (photoFile) {
      try {
        const path = `${crypto.randomUUID()}.${fileExtension(photoFile)}`;
        photoUrl = await uploadPublicFile("products", path, photoFile);
      } catch (e) {
        setError(`Falha ao enviar a foto: ${(e as Error).message}`);
        setSubmitting(false);
        return;
      }
    }

    const { error: updateError } = await supabase
      .from("products")
      .update({
        name,
        unit,
        volume_l: volume ? Number(volume) : null,
        requires_container: requiresContainer,
        container_type_id: requiresContainer && containerTypeId ? containerTypeId : null,
        container_deposit_price: requiresContainer && containerDepositPrice ? Number(containerDepositPrice) : null,
        ...(photoUrl !== undefined ? { photo_url: photoUrl } : {}),
      })
      .eq("id", product.id);

    if (updateError) {
      setError(updateError.message);
      setSubmitting(false);
      return;
    }

    // RN-024: mudança de preço gera histórico — fecha a vigência atual e abre uma nova,
    // em vez de sobrescrever o valor antigo.
    const newPrice = price ? Number(price) : null;
    if (newPrice != null && newPrice !== product.current_price) {
      await supabase
        .from("product_prices")
        .update({ valid_to: new Date().toISOString() })
        .eq("product_id", product.id)
        .is("valid_to", null);
      const { error: priceError } = await supabase.from("product_prices").insert({
        product_id: product.id,
        price: newPrice,
      });
      if (priceError) {
        setError(priceError.message);
        setSubmitting(false);
        return;
      }
    }

    setSubmitting(false);
    onSaved();
  }

  return (
    <div className="fixed inset-0 z-50 bg-navy-dark/50 flex items-center justify-center p-5" onClick={onClose}>
      <div className="bg-white rounded-2xl max-w-lg w-full max-h-[88vh] overflow-y-auto p-5 sm:p-7" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between mb-1">
          <h3 className="font-display font-semibold text-navy-dark text-[15px]">Editar produto</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <X size={18} />
          </button>
        </div>
        <p className="text-xs text-slate-500 mb-5">Você pode trocar a foto e ajustar o preço a qualquer momento.</p>

        <div className="mb-4">
          <label className="label">Foto do produto</label>
          <label className="border-2 border-dashed border-slate-200 rounded-xl h-32 flex flex-col items-center justify-center gap-2 text-slate-400 text-xs cursor-pointer hover:border-navy/30 overflow-hidden">
            {photoPreview || product.photo_url ? (
              <img src={photoPreview ?? product.photo_url ?? undefined} alt="Pré-visualização" className="h-full w-full object-cover" />
            ) : (
              <>
                <ImagePlus size={22} />
                Clique para enviar uma foto
              </>
            )}
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => handlePhotoChange(e.target.files?.[0] ?? null)}
            />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-4">
          <div className="sm:col-span-2">
            <label className="label">Nome do produto</label>
            <input className="input" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div>
            <label className="label">Unidade</label>
            <input className="input" value={unit} onChange={(e) => setUnit(e.target.value)} />
          </div>
          <div>
            <label className="label">Volume (L)</label>
            <input className="input" type="number" value={volume} onChange={(e) => setVolume(e.target.value)} />
          </div>
          <div>
            <label className="label">Preço de venda (R$)</label>
            <input className="input" type="number" value={price} onChange={(e) => setPrice(e.target.value)} />
          </div>
          <div>
            <label className="label">Exige casco?</label>
            <select
              className="input"
              value={requiresContainer ? "sim" : "nao"}
              onChange={(e) => setRequiresContainer(e.target.value === "sim")}
            >
              <option value="nao">Não</option>
              <option value="sim">Sim</option>
            </select>
          </div>
          {requiresContainer && (
            <>
              <div>
                <label className="label">Tipo de casco</label>
                <select className="input" value={containerTypeId} onChange={(e) => setContainerTypeId(e.target.value)}>
                  <option value="">Selecione…</option>
                  {containerTypes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Valor do casco (R$)</label>
                <input
                  className="input"
                  type="number"
                  placeholder="Cobrado se não for devolvido"
                  value={containerDepositPrice}
                  onChange={(e) => setContainerDepositPrice(e.target.value)}
                />
              </div>
            </>
          )}
        </div>

        {error && <p className="text-xs text-red-600 mt-3">{error}</p>}

        <button className="btn-primary w-full mt-6" disabled={submitting || !name} onClick={handleSubmit}>
          {submitting ? "Salvando…" : "Salvar alterações"}
        </button>
      </div>
    </div>
  );
}
