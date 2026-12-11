
import { Construction } from "lucide-react";

const ModulePlaceholder = ({ title, description }) => {
    return (
        <div className="module-placeholder">
            <div className="placeholder-icon">
                <Construction size={30} />
            </div>

            <h2>{title}</h2>
            <p>{description || "This module is being prepared."}</p>

            <span>Coming in the next development phase</span>
        </div>
    );
};

export default ModulePlaceholder;
