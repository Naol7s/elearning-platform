// import { clsx } from "clsx";
// import { twMerge } from "tailwind-merge";

// export function cn(...inputs) {
//   return twMerge(clsx(inputs));
// }

// import { useEffect, useState } from "react"

// export { cn } from "cn"


// const [products, setProducts] = useState([]);

// useEffect(()=>{
//     async function getme() {
//         try {
//             const response = await fetch("");
//             const data = await response.json();
//             setProducts(data.products)
//         } catch (error) {
//             console.log(error)
//         }
        
//     }
//     getIphanodata();
// }, [])
// console.log(products);
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}