
export default function About() {
  return (
    <div className="bg-white mt-10 min-h-screen overflow-x-hidden text-gray-800 font-inter">
      <div className="max-w-8xl mx-auto rounded-b-[40px] sm:rounded-b-[50px]">
        
        {/* Header Section */}
        <section className="bg-gradient-to-r from-yellow-400 to-yellow-500 text-white text-center py-10 sm:py-12 px-4 sm:px-6 rounded-b-[30px] sm:rounded-b-[40px] animate-slideDown">
          <h1 className="font-poppins font-extrabold text-2xl sm:text-3xl md:text-4xl tracking-wide">
            About Us
          </h1>
          <p className="mt-3 max-w-md sm:max-w-lg md:max-w-xl mx-auto text-xs sm:text-sm md:text-base font-normal leading-relaxed opacity-90">
            From preschool to pre-tertiary, our students enjoy fun, interactive, and relevant lessons and are empowered to think beyond the confines of the classroom.
          </p>
        </section>

        {/* Content Section */}
        <section className="px-4 sm:px-6 md:px-12 py-10 sm:py-12 grid grid-cols-1 md:grid-cols-2 gap-y-8 sm:gap-y-12 gap-x-6 md:gap-x-10">
          
          <div className="flex flex-col justify-center">
            <h2 className="font-poppins font-semibold text-base sm:text-lg md:text-xl mb-3 leading-tight text-gray-800">
              Menjangkau Lebih Luas dengan Teknologi
            </h2>
            <p className="text-xs sm:text-sm md:text-base leading-relaxed max-w-sm sm:max-w-md md:max-w-lg text-gray-600">
              Kami memanfaatkan teknologi untuk memperluas akses pendidikan berkualitas, menghubungkan siswa dengan peluang belajar yang inovatif dan interaktif, serta mendukung perkembangan holistik mereka.
            </p>
          </div>

          <div className="flex justify-center md:justify-end">
            <div
              className="bg-yellow-100 rounded-3xl w-36 h-36 sm:w-48 sm:h-48 md:w-64 md:h-64 flex items-center justify-center overflow-hidden shadow-lg hover:scale-105 transition-transform duration-300"
              style={{ clipPath: 'ellipse(50% 60% at 50% 50%)' }}
            >
              <img
                alt="Young girl with curly hair writing in a notebook at a desk in a classroom"
                className="w-full h-full object-cover"
                src="https://storage.googleapis.com/a1aa/image/7b563a04-d554-43b3-d194-e4e0f37554e5.jpg"
                onError={(e) => {
                  e.target.src = 'https://via.placeholder.com/300';
                }}
              />
            </div>
          </div>

          <div className="flex justify-center md:justify-start order-2 md:order-1">
            <div
              className="bg-yellow-100 rounded-3xl w-36 h-36 sm:w-48 sm:h-48 md:w-64 md:h-64 flex items-center justify-center overflow-hidden shadow-lg hover:scale-105 transition-transform duration-300"
              style={{ clipPath: 'ellipse(50% 60% at 50% 50%)' }}
            >
              <img
                alt="Young girl with curly hair using a tablet device while sitting at a table"
                className="w-full h-full object-cover"
                src="https://storage.googleapis.com/a1aa/image/7cacf0c3-8c11-4773-7d89-9087bf90956d.jpg"
                onError={(e) => {
                  e.target.src = 'https://via.placeholder.com/300';
                }}
              />
            </div>
          </div>

          <div className="flex flex-col justify-center order-1 md:order-2">
            <h2 className="font-poppins font-semibold text-base sm:text-lg md:text-xl mb-3 leading-tight text-gray-800">
              Solusi Digital untuk Usaha Lokal
            </h2>
            <p className="text-xs sm:text-sm md:text-base leading-relaxed max-w-sm sm:max-w-md md:max-w-lg text-gray-600">
              Kami menyediakan platform digital yang mendukung usaha lokal untuk berkembang, menghubungkan pedagang dengan pelanggan melalui teknologi yang mudah digunakan dan efisien.
            </p>
          </div>
          
          <div className="flex flex-col justify-center">
            <h2 className="font-poppins font-semibold text-base sm:text-lg md:text-xl mb-3 leading-tight text-gray-800">
              Memberdayakan Pedagang, Menggerakkan Ekonomi
            </h2>
            <p className="text-xs sm:text-sm md:text-base leading-relaxed max-w-sm sm:max-w-md md:max-w-lg text-gray-600">
              Dengan memberdayakan pedagang lokal melalui pelatihan dan teknologi, kami membantu mendorong pertumbuhan ekonomi yang inklusif dan berkelanjutan di komunitas kami.
            </p>
          </div>
          
          <div className="flex justify-center md:justify-end">
            <div
              className="bg-yellow-100 rounded-3xl w-36 h-36 sm:w-48 sm:h-48 md:w-64 md:h-64 flex items-center justify-center overflow-hidden shadow-lg hover:scale-105 transition-transform duration-300"
              style={{ clipPath: 'ellipse(50% 60% at 50% 50%)' }}
            >
              <img
                alt="Young girl with curly hair writing in a notebook at a desk in a classroom"
                className="w-full h-full object-cover"
                src="https://storage.googleapis.com/a1aa/image/7b563a04-d554-43b3-d194-e4e0f37554e5.jpg"
                onError={(e) => {
                  e.target.src = 'https://via.placeholder.com/300';
                }}
              />
            </div>
          </div>
        </section>

        {/* Dev */}
        <section className="px-4 sm:px-6 md:px-12 py-10 sm:py-12 text-center">
          <h3 className="font-poppins font-semibold text-base sm:text-lg md:text-xl mb-6 tracking-wide text-gray-800">
            Tim Pengembang
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 gap-6 sm:gap-8 md:gap-10 justify-items-center">
            {[
              { name: 'Widan', img: 'https://storage.googleapis.com/a1aa/image/2deb1f0e-cdfd-4b7f-1423-0967647ea5b5.jpg', alt: 'Man with short hair wearing black shirt giving thumbs up gesture' },
              { name: 'Sarip', img: 'https://storage.googleapis.com/a1aa/image/931ba683-f822-402d-e5cf-cd40a19d16c9.jpg', alt: 'Woman with curly hair and glasses holding a folder and pen, wearing a navy blazer' },
              { name: 'Afan', img: 'https://storage.googleapis.com/a1aa/image/2deb1f0e-cdfd-4b7f-1423-0967647ea5b5.jpg', alt: 'Man with short hair wearing black shirt giving thumbs up gesture' },
              { name: 'Dimas', img: 'https://storage.googleapis.com/a1aa/image/2deb1f0e-cdfd-4b7f-1423-0967647ea5b5.jpg', alt: 'Man with short hair wearing black shirt giving thumbs up gesture' },
            ].map((developer, index) => (
              <div key={index} className="relative w-28 sm:w-32 md:w-36">
                <img
                  alt={developer.alt}
                  className="w-full h-auto rounded-lg shadow-md hover:scale-105 transition-transform duration-300"
                  src={developer.img}
                  onError={(e) => {
                    e.target.src = 'https://via.placeholder.com/150';
                  }}
                />
                <div className="absolute -bottom-4 left-1/2 transform -translate-x-1/2 bg-yellow-300 px-3 sm:px-4 py-1 text-xs sm:text-sm font-poppins font-semibold tracking-wide rounded shadow">
                  {developer.name}
                </div>
              </div>
            ))}
          </div>
          <div className="mt-8 sm:mt-10">
            <div className="h-1 w-24 mx-auto bg-yellow-300 rounded-full"></div>
            <div className="h-1 w-16 mx-auto mt-2 bg-yellow-300 rounded-full"></div>
          </div>
        </section>
      </div>

      {/* Custom (Belum Jadi) */}
      <style>{`
        @keyframes slideDown {
          from {
            transform: translateY(-50px);
            opacity: 1;
          }
          to {
            transform: translateY(0);
            opacity: 1;
          }
        }
        .animate-slideDown {
          animation: slideDown 0.8s ease-out forwards;
        }
      `}</style>
    </div>
  );
}