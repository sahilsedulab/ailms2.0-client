import { TimeSpentChart } from "@/components/timeSpentChart";


const StudentSettings = () => {

    return (
        <>
            {/* Time Spent Analytics */}
            <div className="relative z-10 animate-fade-in" style={{ animationDelay: '0.45s' }}>
                <TimeSpentChart />
            </div>
        </>
    )
}

export default StudentSettings;