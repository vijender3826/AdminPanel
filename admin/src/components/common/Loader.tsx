import "./loader.css";
import React from "react";

const Loader = () => {
  return (
    <div className="h-screen">
      <div className="loader-wrap h-screen">
        <div className="loader">
          {[...Array(10)].map((_, i) => (
            <span className="loader-item" key={i}></span>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Loader;
