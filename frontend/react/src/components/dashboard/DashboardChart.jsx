// import { useMemo } from "react";
// import {
//   Card,
//   CardContent,
//   CardDescription,
//   CardHeader,
//   CardTitle,
// } from "../ui/card";
// import { Badge } from "../ui/badge";

// const DEFAULT_DATA = [
//   { label: "Mon", value: 45 },
//   { label: "Tue", value: 70 },
//   { label: "Wed", value: 55 },
//   { label: "Thu", value: 90 },
//   { label: "Fri", value: 80 },
//   { label: "Sat", value: 60 },
//   { label: "Sun", value: 40 },
// ];

// export default function DashboardChart({
//   title = "Weekly Learning Activity",
//   description = "Completed lessons and coding exercises",
//   badgeText = "Last 7 Days",
//   data = DEFAULT_DATA,
//   unit = "",
//   barColorClass = "bg-emerald-600 hover:bg-emerald-500",
// }) {
//   const maxValue = useMemo(() => {
//     if (!data || data.length === 0) return 100;
//     const highest = Math.max(...data.map((item) => Number(item.value) || 0));
//     return highest > 0 ? highest : 100;
//   }, [data]);

//   return (
//     <Card className="shadow-xs">
//       <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-4">
//         <div>
//           <CardTitle className="text-base font-semibold">{title}</CardTitle>
//           {description && (
//             <CardDescription className="mt-1 text-xs">
//               {description}
//             </CardDescription>
//           )}
//         </div>
//         {badgeText && (
//           <Badge variant="secondary" className="text-xs font-normal">
//             {badgeText}
//           </Badge>
//         )}
//       </CardHeader>

//       <CardContent>
//         {!data || data.length === 0 ? (
//           <div className="flex h-48 items-center justify-center rounded-lg border border-dashed text-xs text-muted-foreground">
//             No chart data available yet.
//           </div>
//         ) : (
//           <div className="flex h-48 items-end justify-between gap-2 pt-6 sm:gap-4">
//             {data.map((item, idx) => {
//               const numericValue = Number(item.value) || 0;
//               const heightPercent = Math.max(
//                 Math.round((numericValue / maxValue) * 100),
//                 4
//               );

//               return (
//                 <div
//                   key={item.label ?? idx}
//                   className="group flex h-full flex-1 flex-col items-center justify-end gap-2"
//                 >
//                   <span className="text-[11px] font-medium text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100">
//                     {numericValue}
//                     {unit}
//                   </span>

//                   <div className="flex w-full flex-1 items-end justify-center">
//                     <div
//                       style={{ height: `${heightPercent}%` }}
//                       title={`${item.label}: ${numericValue}${unit}`}
//                       className={`w-full max-w-[36px] rounded-t-md transition-all duration-300 ${barColorClass}`}
//                     />
//                   </div>

//                   <span className="truncate text-[11px] font-medium text-muted-foreground">
//                     {item.label}
//                   </span>
//                 </div>
//               );
//             })}
//           </div>
//         )}
//       </CardContent>
//     </Card>
//   );
// }