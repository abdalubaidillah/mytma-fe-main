export const fetcher = async (url: string) => {
   const res = await fetch(url)

   if (!res.ok) {
      const text = await res.text()
      throw new Error(text)
   }

   return res.json()
}
