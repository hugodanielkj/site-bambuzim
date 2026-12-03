"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { deleteProductAction, saveProductAction } from "@/app/admin/actions";
import { ShareButton } from "@/components/admin/share-button";
import { CameraIcon, CheckIcon, CloseIcon, PlusIcon } from "@/components/icons";
import {
  Button,
  ErrorNote,
  Field,
  Input,
  LinkButton,
  Textarea,
  chipClasses,
  cx,
  inputClasses,
} from "@/components/ui";
import {
  AUDIENCES,
  AUDIENCE_LABEL,
  CATEGORIES,
  GENDERS,
  ONE_SIZE,
  findCategory,
  genderLabel,
  type Audience,
  type Gender,
} from "@/domain/catalog";
import { centsToInput } from "@/domain/money";
import { ALL_SIZES, MAIN_SIZES, normalizeSize, sortSizes } from "@/domain/sizes";
import { compressImage } from "@/lib/compress-image";

const MAX_PHOTOS = 5;

type Photo =
  | { kind: "existing"; id: string; url: string }
  | { kind: "new"; key: string; file: File; url: string };

export type ProductFormValues = {
  id: string;
  name: string;
  brand: string;
  description: string;
  store: string;
  priceCents: number;
  sizes: string[];
  audience: Audience;
  category: string;
  gender: Gender;
  isVisible: boolean;
  /** Unidades ainda não vendidas por tamanho (tamanho ausente = sob demanda). */
  stock: Record<string, number>;
  /** Unidades reservadas em pedidos aguardando Pix, por tamanho. */
  reserved: Record<string, number>;
  photos: { id: string; url: string }[];
};

type Props = {
  product?: ProductFormValues;
  suggestions: { stores: string[]; brands: string[]; lastStore: string };
  baseUrl: string;
};

export function ProductForm({ product, suggestions, baseUrl }: Props) {
  const router = useRouter();
  const formId = useId();
  const fileInput = useRef<HTMLInputElement>(null);
  const [pending, startTransition] = useTransition();
  const [preparing, setPreparing] = useState(0);
  const [error, setError] = useState<string>();
  const [created, setCreated] = useState<{ id: string; name: string } | null>(null);

  const [photos, setPhotos] = useState<Photo[]>(
    product?.photos.map((p) => ({ kind: "existing", ...p })) ?? [],
  );
  const [name, setName] = useState(product?.name ?? "");
  const [price, setPrice] = useState(product ? centsToInput(product.priceCents) : "");
  const [audience, setAudience] = useState<Audience>(product?.audience ?? "bebes");
  const [category, setCategory] = useState(product?.category ?? "roupas");
  const [gender, setGender] = useState<Gender>(product?.gender ?? "unissex");
  const [sizes, setSizes] = useState<string[]>(product?.sizes ?? []);
  // Texto do campo de quantidade por tamanho ("" = sob demanda).
  const [stock, setStock] = useState<Record<string, string>>(() =>
    Object.fromEntries(Object.entries(product?.stock ?? {}).map(([k, v]) => [k, String(v)])),
  );
  const [brand, setBrand] = useState(product?.brand ?? "");
  const [store, setStore] = useState(product?.store ?? suggestions.lastStore);
  const [description, setDescription] = useState(product?.description ?? "");
  const [isVisible, setIsVisible] = useState(product?.isVisible ?? true);
  const [showMoreSizes, setShowMoreSizes] = useState(
    product?.sizes.some((s) => s !== ONE_SIZE && !MAIN_SIZES[product.audience].includes(s)) ??
      false,
  );
  const [customSize, setCustomSize] = useState("");
  const [showDetails, setShowDetails] = useState(Boolean(product?.description));

  // Libera as prévias locais da memória ao sair da tela.
  const photosRef = useRef(photos);
  useEffect(() => {
    photosRef.current = photos;
  }, [photos]);
  useEffect(
    () => () => photosRef.current.forEach((p) => p.kind === "new" && URL.revokeObjectURL(p.url)),
    [],
  );

  const addFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    const room = MAX_PHOTOS - photos.length;
    const selected = Array.from(files).slice(0, room);
    if (files.length > room) setError(`Máximo de ${MAX_PHOTOS} fotos por peça.`);
    setPreparing(selected.length);
    const prepared = await Promise.all(
      selected.map(async (f) => {
        const file = await compressImage(f);
        return {
          kind: "new" as const,
          key: crypto.randomUUID(),
          file,
          url: URL.createObjectURL(file),
        };
      }),
    );
    setPreparing(0);
    setPhotos((current) => [...current, ...prepared].slice(0, MAX_PHOTOS));
    if (fileInput.current) fileInput.current.value = "";
  };

  const removePhoto = (index: number) => {
    setPhotos((current) => {
      const photo = current[index];
      if (photo?.kind === "new") URL.revokeObjectURL(photo.url);
      return current.filter((_, i) => i !== index);
    });
  };

  const makeCover = (index: number) =>
    setPhotos((current) => [current[index]!, ...current.filter((_, i) => i !== index)]);

  /** Ao escolher o tipo: garrafinha/perfume já vêm como "tamanho único"; roupa pede tamanhos. */
  const chooseCategory = (nextAudience: Audience, slug: string) => {
    setCategory(slug);
    const hasSizes = findCategory(nextAudience, slug)?.hasSizes ?? true;
    setSizes((current) => {
      if (!hasSizes) return [ONE_SIZE];
      return current.length === 1 && current[0] === ONE_SIZE ? [] : current;
    });
  };

  const chooseAudience = (next: Audience) => {
    if (next === audience) return;
    setAudience(next);
    setShowMoreSizes(false);
    setSizes([]); // tamanhos de bebê não servem para adulto (e vice-versa)
    chooseCategory(next, CATEGORIES[next][0]!.slug);
  };

  /** "Único" é exclusivo: escolher um tamanho tira o "Único", e vice-versa. */
  const toggleSize = (size: string) =>
    setSizes((current) => {
      if (current.includes(size)) return current.filter((s) => s !== size);
      if (size === ONE_SIZE) return [ONE_SIZE];
      return sortSizes([...current.filter((s) => s !== ONE_SIZE), size]);
    });

  const addCustomSize = () => {
    const size = normalizeSize(customSize);
    if (size) setSizes((current) => sortSizes([...current.filter((s) => s !== ONE_SIZE), size]));
    setCustomSize("");
  };

  const resetForNext = () => {
    photos.forEach((p) => p.kind === "new" && URL.revokeObjectURL(p.url));
    setPhotos([]);
    setName("");
    setPrice("");
    setSizes(findCategory(audience, category)?.hasSizes === false ? [ONE_SIZE] : []);
    setStock({});
    setDescription("");
    setCreated(null);
    setError(undefined);
    // loja, marca, público, tipo e gênero ficam: a V costuma cadastrar várias peças parecidas seguidas
    window.scrollTo({ top: 0 });
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    setError(undefined);
    if (photos.length === 0) return setError("Adicione pelo menos uma foto 📸");
    if (sizes.length === 0) return setError("Escolha pelo menos um tamanho");

    const formData = new FormData();
    formData.set("name", name);
    formData.set("price", price);
    formData.set("brand", brand);
    formData.set("store", store);
    formData.set("description", description);
    formData.set("isVisible", String(isVisible));
    sizes.forEach((s) => formData.append("sizes", s));
    formData.set("audience", audience);
    formData.set("category", category);
    formData.set("gender", gender);
    formData.set(
      "stock",
      JSON.stringify(
        Object.fromEntries(sizes.filter((s) => stock[s]?.trim()).map((s) => [s, Number(stock[s])])),
      ),
    );

    let newIndex = 0;
    const slots = photos.map((p) => {
      if (p.kind === "existing") return { existingId: p.id };
      formData.append("newPhotos", p.file);
      return { newIndex: newIndex++ };
    });
    formData.set("photoSlots", JSON.stringify(slots));

    startTransition(async () => {
      const result = await saveProductAction(product?.id ?? null, formData);
      if (!result.ok) return setError(result.error);
      if (product) {
        router.push("/admin/pecas");
      } else {
        setCreated({ id: result.data.id, name });
        window.scrollTo({ top: 0 });
      }
    });
  };

  if (created) {
    return (
      <div className="animate-surge flex flex-col items-center py-10 text-center">
        <span className="bg-salvia-100 text-oliva grid size-16 place-items-center rounded-full">
          <CheckIcon size={30} />
        </span>
        <h2 className="mt-5 text-2xl">Publicada na vitrine!</h2>
        <p className="text-musgo mt-1">{created.name}</p>
        <div className="mt-8 w-full space-y-3">
          <Button size="lg" block onClick={resetForNext}>
            <CameraIcon size={20} /> Cadastrar outra peça
          </Button>
          <ShareButton
            block
            url={`${baseUrl}/p/${created.id}`}
            text={`${created.name} 💛`}
            label="Compartilhar esta peça"
          />
          <LinkButton href={`/p/${created.id}`} variant="ghost" block>
            Ver na vitrine
          </LinkButton>
        </div>
      </div>
    );
  }

  return (
    <form id={formId} onSubmit={submit} className="space-y-7">
      {/* FOTOS: o mais importante, por isso vem primeiro e é grande */}
      <section>
        <input
          ref={fileInput}
          type="file"
          accept="image/*"
          multiple
          hidden
          onChange={(e) => addFiles(e.target.files)}
        />
        {photos.length === 0 && preparing === 0 ? (
          <button
            type="button"
            onClick={() => fileInput.current?.click()}
            className="rounded-nuvem border-salvia-200 bg-salvia-50 text-oliva active:bg-salvia-100 flex aspect-[4/3] w-full flex-col items-center justify-center gap-3 border-2 border-dashed transition-colors"
          >
            <span className="shadow-macia grid size-16 place-items-center rounded-full bg-white">
              <CameraIcon size={30} />
            </span>
            <span className="font-semibold">Tirar ou escolher fotos</span>
            <span className="text-musgo text-sm">até {MAX_PHOTOS} fotos · a primeira é a capa</span>
          </button>
        ) : (
          <div className="grid grid-cols-3 gap-2">
            {photos.map((photo, i) => (
              <div
                key={photo.kind === "new" ? photo.key : photo.id}
                className="animate-surge relative aspect-[4/5]"
              >
                <img src={photo.url} alt="" className="size-full rounded-2xl object-cover" />
                <button
                  type="button"
                  onClick={() => removePhoto(i)}
                  aria-label="Remover foto"
                  className="bg-creme/90 text-oliva absolute top-1.5 right-1.5 grid size-8 place-items-center rounded-full shadow"
                >
                  <CloseIcon size={16} />
                </button>
                {i === 0 ? (
                  <span className="bg-oliva text-creme absolute bottom-1.5 left-1.5 rounded-full px-2 py-0.5 text-[0.65rem] font-bold">
                    Capa
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => makeCover(i)}
                    className="bg-creme/90 text-oliva absolute bottom-1.5 left-1.5 rounded-full px-2 py-0.5 text-[0.65rem] font-bold"
                  >
                    Tornar capa
                  </button>
                )}
              </div>
            ))}
            {Array.from({ length: preparing }).map((_, i) => (
              <div
                key={`prep-${i}`}
                className="bg-linho text-musgo grid aspect-[4/5] animate-pulse place-items-center rounded-2xl text-xs"
              >
                preparando…
              </div>
            ))}
            {photos.length + preparing < MAX_PHOTOS && (
              <button
                type="button"
                onClick={() => fileInput.current?.click()}
                className="border-salvia-200 bg-salvia-50 text-oliva flex aspect-[4/5] flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed"
              >
                <PlusIcon />
                <span className="text-xs font-semibold">Foto</span>
              </button>
            )}
          </div>
        )}
      </section>

      <fieldset>
        <legend className="text-oliva mb-2 text-sm font-semibold">Para quem?</legend>
        <div className="bg-linho grid grid-cols-2 gap-1 rounded-full p-1">
          {AUDIENCES.map((a) => (
            <button
              key={a}
              type="button"
              onClick={() => chooseAudience(a)}
              aria-pressed={audience === a}
              className={cx(
                "h-10 rounded-full text-sm font-semibold transition-colors",
                audience === a ? "bg-oliva text-creme shadow-macia" : "text-musgo",
              )}
            >
              {AUDIENCE_LABEL[a]}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="text-oliva mb-2 text-sm font-semibold">Tipo</legend>
        <div className="flex flex-wrap gap-2">
          {CATEGORIES[audience].map((c) => (
            <button
              key={c.slug}
              type="button"
              onClick={() => chooseCategory(audience, c.slug)}
              aria-pressed={category === c.slug}
              className={chipClasses(category === c.slug)}
            >
              {c.label}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="text-oliva mb-2 text-sm font-semibold">Gênero</legend>
        <div className="flex flex-wrap gap-2">
          {GENDERS.map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setGender(g)}
              aria-pressed={gender === g}
              className={chipClasses(gender === g)}
            >
              {genderLabel(audience, g)}
            </button>
          ))}
        </div>
      </fieldset>

      <Field label="Nome da peça">
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={
            audience === "bebes" ? "Ex.: Conjunto moletom urso" : "Ex.: Relógio Tommy dourado"
          }
          required
          minLength={2}
          maxLength={80}
          autoCapitalize="sentences"
        />
      </Field>

      <Field label="Preço final">
        <div className="relative">
          <span className="text-musgo pointer-events-none absolute top-1/2 left-4 -translate-y-1/2">
            R$
          </span>
          <Input
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            inputMode="decimal"
            placeholder="89,90"
            required
            className="pl-11"
          />
        </div>
      </Field>

      <fieldset>
        <legend className="text-oliva mb-2 text-sm font-semibold">Tamanhos disponíveis</legend>
        <div className="flex flex-wrap gap-2">
          {[
            ...new Set([
              ONE_SIZE,
              ...(showMoreSizes ? ALL_SIZES[audience] : MAIN_SIZES[audience]),
              ...sizes,
            ]),
          ].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => toggleSize(s)}
              aria-pressed={sizes.includes(s)}
              className={chipClasses(sizes.includes(s))}
            >
              {s}
            </button>
          ))}
          {!showMoreSizes && (
            <button
              type="button"
              onClick={() => setShowMoreSizes(true)}
              className={cx(chipClasses(false), "text-musgo")}
            >
              + outros
            </button>
          )}
        </div>
        {showMoreSizes && (
          <div className="mt-3 flex gap-2">
            <input
              value={customSize}
              onChange={(e) => setCustomSize(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addCustomSize();
                }
              }}
              placeholder="Outro tamanho (ex.: 10-12)"
              maxLength={12}
              className={cx(inputClasses, "py-2.5")}
            />
            <Button
              type="button"
              variant="secondary"
              onClick={addCustomSize}
              disabled={!customSize.trim()}
            >
              Incluir
            </Button>
          </div>
        )}
      </fieldset>

      {sizes.length > 0 && (
        <fieldset>
          <legend className="text-oliva mb-1 text-sm font-semibold">
            Quantidade disponível <span className="text-musgo font-normal">(opcional)</span>
          </legend>
          <p className="text-musgo mb-3 text-sm">
            Em branco = sob demanda, sem limite. Com número, a peça esgota sozinha.
          </p>
          <div className="space-y-2">
            {sizes.map((s) => {
              const reserved = product?.reserved[s] ?? 0;
              return (
                <label
                  key={s}
                  className="ring-areia flex items-center gap-3 rounded-2xl bg-white/70 py-2 pr-2 pl-4 ring-1"
                >
                  <span className="text-oliva min-w-14 font-semibold">
                    {s === ONE_SIZE ? "Unidades" : s}
                  </span>
                  <span className="text-musgo flex-1 text-xs">
                    {reserved > 0
                      ? `${reserved} reservada${reserved > 1 ? "s" : ""} aguardando Pix`
                      : ""}
                  </span>
                  <input
                    value={stock[s] ?? ""}
                    onChange={(e) =>
                      setStock((current) => ({
                        ...current,
                        [s]: e.target.value.replace(/\D/g, "").slice(0, 3),
                      }))
                    }
                    inputMode="numeric"
                    placeholder="∞"
                    aria-label={`Quantidade ${s === ONE_SIZE ? "" : `no tamanho ${s}`}`}
                    className={cx(inputClasses, "!w-20 shrink-0 py-2 text-center")}
                  />
                </label>
              );
            })}
          </div>
        </fieldset>
      )}

      <Field label="Loja" hint="Só você vê. Organiza sua lista de compras.">
        <Input
          value={store}
          onChange={(e) => setStore(e.target.value)}
          list={`${formId}-stores`}
          placeholder="Ex.: Carter's Outlet Orlando"
          maxLength={80}
        />
        <datalist id={`${formId}-stores`}>
          {suggestions.stores.map((s) => (
            <option key={s} value={s} />
          ))}
        </datalist>
      </Field>

      <Field label="Marca (opcional)">
        <Input
          value={brand}
          onChange={(e) => setBrand(e.target.value)}
          list={`${formId}-brands`}
          placeholder="Ex.: Carter's"
          maxLength={40}
        />
        <datalist id={`${formId}-brands`}>
          {[
            ...new Set([
              ...suggestions.brands,
              "Carter's",
              "GAP",
              "Tommy Hilfiger",
              "OshKosh",
              "Victoria's Secret",
              "Ray-Ban",
            ]),
          ].map((b) => (
            <option key={b} value={b} />
          ))}
        </datalist>
      </Field>

      {showDetails ? (
        <Field label="Detalhes (opcional)">
          <Textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Ex.: Conjunto 2 peças, algodão macio, forrado por dentro."
            maxLength={500}
          />
        </Field>
      ) : (
        <button
          type="button"
          onClick={() => setShowDetails(true)}
          className="text-oliva decoration-areia text-sm font-semibold underline underline-offset-4"
        >
          + Adicionar detalhes
        </button>
      )}

      {product && (
        <label className="ring-areia flex items-center justify-between rounded-2xl bg-white/70 px-4 py-3.5 ring-1">
          <span className="text-oliva font-semibold">Mostrar na vitrine</span>
          <input
            type="checkbox"
            checked={isVisible}
            onChange={(e) => setIsVisible(e.target.checked)}
            className="accent-oliva size-5"
          />
        </label>
      )}

      <ErrorNote>{error}</ErrorNote>

      <Button type="submit" size="lg" block disabled={pending || preparing > 0}>
        {pending ? "Enviando fotos…" : product ? "Salvar alterações" : "Publicar na vitrine"}
      </Button>

      {product && (
        <div className="flex flex-col items-center gap-3 pt-2">
          <Link
            href={`/p/${product.id}`}
            className="text-musgo text-sm underline underline-offset-4"
          >
            Ver na vitrine
          </Link>
          <Button
            type="button"
            variant="danger"
            disabled={pending}
            onClick={() => {
              if (!window.confirm("Apagar esta peça? Pedidos já feitos continuam guardados."))
                return;
              startTransition(async () => {
                const result = await deleteProductAction(product.id);
                if (result && !result.ok) setError(result.error);
              });
            }}
          >
            Apagar peça
          </Button>
        </div>
      )}
    </form>
  );
}
