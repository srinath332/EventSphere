import { Link } from 'react-router-dom';
import { FaCheckCircle } from 'react-icons/fa';

const PaymentSuccess = () => {
    return (
        <div className="min-h-[70vh] flex flex-col items-center justify-center p-4">
            <div className="surface-card w-full max-w-lg p-8 text-center sm:p-12">
                <div className="mx-auto mb-6 flex h-[76px] w-[76px] items-center justify-center rounded-[25px] bg-[#edf4d8] shadow-inner">
                    <FaCheckCircle className="text-3xl text-[#638329]" />
                </div>
                <p className="mb-2 text-[0.65rem] font-black uppercase tracking-[0.2em] text-[#7b8960]">You're on the list</p>
                <h1 className="mb-4 text-3xl font-black tracking-[-0.05em] text-neutral-950 sm:text-4xl">Booking confirmed</h1>
                <p className="mb-8 text-sm leading-7 text-neutral-500">Your ticket has been booked successfully. A confirmation email is on its way.</p>
                <div className="space-y-3">
                    <Link to="/dashboard" className="primary-button w-full">
                        View My Tickets
                    </Link>
                    <Link to="/" className="secondary-button w-full">
                        Discover More Events
                    </Link>
                </div>
            </div>
        </div>
    );
};

export default PaymentSuccess;