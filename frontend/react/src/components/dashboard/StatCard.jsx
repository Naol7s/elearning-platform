// import { TrendingUp, TrendingDown } from "lucide-react";
// import { Card, CardContent } from "../ui/card";

// export default function StatCard({
//   title,
//   value,
//   subtitle = "",
//   icon: Icon = null,
//   trend = null,
//   trendLabel = "",
// }) {
//   const isPositive = typeof trend === "number" && trend >= 0;

//   return (
//     <Card className="shadow-xs transition-shadow hover:shadow-sm">
//       <CardContent className="p-5">
//         <div className="flex items-start justify-between gap-4">
//           <div className="space-y-1">
//             <p className="text-xs font-medium text-muted-foreground">{title}</p>
//             <p className="text-2xl font-bold tracking-tight text-foreground">
//               {value}
//             </p>
//           </div>

//           {Icon && (
//             <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
//               <Icon className="h-5 w-5" />
//             </div>
//           )}
//         </div>

//         {(subtitle || typeof trend === "number") && (
//           <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
//             {typeof trend === "number" && (
//               <span
//                 className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-medium ${
//                   isPositive
//                     ? "bg-emerald-50 text-emerald-700"
//                     : "bg-red-50 text-red-700"
//                 }`}
//               >
//                 {isPositive ? (
//                   <TrendingUp className="h-3 w-3" />
//                 ) : (
//                   <TrendingDown className="h-3 w-3" />
//                 )}
//                 {isPositive ? `+${trend}%` : `${trend}%`}
//               </span>
//             )}

//             {(trendLabel || subtitle) && (
//               <span className="text-muted-foreground">
//                 {trendLabel || subtitle}
//               </span>
//             )}
//           </div>
//         )}
//       </CardContent>
//     </Card>
//   );
// }