"use client";
import { create } from "zustand";

// Filtro de /productos (dic-2026): lo comparten la barra (chips, Categorías,
// buscador) y la lista de secciones. `ver` = slug de una sección, el atajo
// "ilustradores" (todas las tiendas de partners) o null = todo el catálogo.
// Vive en ?ver= de la URL; se lee y escribe en el cliente para que la página
// siga siendo estática.
interface FiltroCatalogoStore {
  ver: string | null;
  setVer: (ver: string | null) => void;
}

export const useFiltroCatalogo = create<FiltroCatalogoStore>((set) => ({
  ver: null,
  setVer: (ver) => set({ ver }),
}));
