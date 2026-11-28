// import React, { useState } from "react";

// interface BusinessHoursProps {
//     field: any;
//     handleInputChange: (hours: Record<string, string>) => void;
// }

// const daysOfWeek = [
//     "monday",
//     "tuesday",
//     "wednesday",
//     "thursday",
//     "friday",
//     "saturday",
//     "sunday",
// ];

// const BusinessHours: React.FC<BusinessHoursProps> = ({ field = {}, handleInputChange }) => {
//     const [hours, setHours] = useState<Record<string, string>>(field.value);

//     const handleChange = (day: string, start: string, end: string, closed: boolean) => {
//         const newHours = {
//             ...hours,
//             [day]: closed ? "Closed" : `${start} - ${end}`,
//         };
//         setHours(newHours);
//         // handleInputChange(newHours);
//     };

//     return (
//         <div className="space-y-2">
//             <h3 className="text-lg font-semibold text-gray-800">Business Hours</h3>
//             {daysOfWeek.map((day) => {
//                 const isClosed = hours[day]?.toLowerCase() === "closed";
//                 const [start, end] = isClosed ? ["", ""] : (hours[day]?.split(" - ") || ["", ""]);

//                 return (
//                     <div key={day} className="flex items-center gap-4">
//                         <label className="capitalize w-28 font-medium text-gray-700">{day}</label>
//                         <input
//                             type="time"
//                             value={start}
//                             disabled={isClosed}
//                             onChange={(e) => handleChange(day, e.target.value, end, false)}
//                             className="border border-gray-300 rounded-lg px-2 py-1.5 focus:ring-2 focus:ring-primary focus:border-transparent"
//                         />
//                         <span>-</span>
//                         <input
//                             type="time"
//                             value={end}
//                             disabled={isClosed}
//                             onChange={(e) => handleChange(day, start, e.target.value, false)}
//                             className="border border-gray-300 rounded-lg px-2 py-1.5 focus:ring-2 focus:ring-primary focus:border-transparent"
//                         />
//                         <label className="flex items-center gap-1 text-sm text-gray-600">
//                             <input
//                                 type="checkbox"
//                                 checked={isClosed}
//                                 onChange={(e) => handleChange(day, start, end, e.target.checked)}
//                             />
//                             Closed
//                         </label>
//                     </div>
//                 );
//             })}
//         </div>
//     );
// };

// export default BusinessHours;
